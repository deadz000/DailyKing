import Database from 'better-sqlite3'
import { app } from 'electron'
import path from 'path'
import { getWorkDayStartHour } from './store'

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function getWorkDay(startHour: number = 8): string {
  const now = new Date()
  const today = new Date(now)
  if (now.getHours() < startHour) {
    today.setDate(today.getDate() - 1)
  }
  return toLocalDateStr(today)
}

export function getCurrentWorkDay(): string {
  return getWorkDay(getWorkDayStartHour())
}

let db: Database.Database | null = null

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = path.join(app.getPath('userData'), 'dailyking.db')
    db = new Database(dbPath)
    db.pragma('journal_mode = WAL')
    initTables(db)
  }
  return db
}

function migrateSchema(db: Database.Database): void {
  const columns = db.prepare("PRAGMA table_info(reports)").all() as Array<{ name: string }>
  const columnNames = columns.map(c => c.name)

  if (!columnNames.includes('report_type')) {
    db.exec(`ALTER TABLE reports ADD COLUMN report_type TEXT NOT NULL DEFAULT 'daily'`)
  }
  if (!columnNames.includes('start_date')) {
    db.exec(`ALTER TABLE reports ADD COLUMN start_date TEXT DEFAULT NULL`)
  }
  if (!columnNames.includes('end_date')) {
    db.exec(`ALTER TABLE reports ADD COLUMN end_date TEXT DEFAULT NULL`)
  }

  db.exec(`CREATE INDEX IF NOT EXISTS idx_reports_type ON reports(report_type)`)
}

function initTables(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      app_name TEXT NOT NULL,
      window_title TEXT NOT NULL DEFAULT '',
      duration_sec INTEGER NOT NULL DEFAULT 15,
      recorded_at TEXT NOT NULL
    )
  `)

  db.exec(`
    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      vent_text TEXT NOT NULL,
      style TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      report_type TEXT NOT NULL DEFAULT 'daily',
      start_date TEXT DEFAULT NULL,
      end_date TEXT DEFAULT NULL
    )
  `)

  db.exec(`CREATE INDEX IF NOT EXISTS idx_activities_date ON activities(date)`)
  migrateSchema(db)
}

export interface Activity {
  id: number
  date: string
  app_name: string
  window_title: string
  duration_sec: number
  recorded_at: string
}

export function insertActivity(activity: Omit<Activity, 'id'>): void {
  const db = getDb()
  const stmt = db.prepare(
    'INSERT INTO activities (date, app_name, window_title, duration_sec, recorded_at) VALUES (?, ?, ?, ?, ?)'
  )
  stmt.run(activity.date, activity.app_name, activity.window_title, activity.duration_sec, activity.recorded_at)
}

export function getTodayActivities(workDay?: string): Activity[] {
  const db = getDb()
  const date = workDay ?? getCurrentWorkDay()
  const stmt = db.prepare('SELECT * FROM activities WHERE date = ? ORDER BY recorded_at ASC')
  return stmt.all(date) as Activity[]
}

export function deleteActivityByApp(date: string, appName: string, windowTitle?: string): number {
  const db = getDb()
  if (windowTitle !== undefined) {
    const stmt = db.prepare('DELETE FROM activities WHERE date = ? AND app_name = ? AND window_title = ?')
    const result = stmt.run(date, appName, windowTitle)
    return result.changes
  }
  const stmt = db.prepare('DELETE FROM activities WHERE date = ? AND app_name = ?')
  const result = stmt.run(date, appName)
  return result.changes
}

/** 删除日期范围内匹配的轨迹（阶段/历史视图使用，避免误删今日数据） */
export function deleteActivityByAppRange(
  startDate: string,
  endDate: string,
  appName: string,
  windowTitle?: string
): number {
  const db = getDb()
  if (windowTitle !== undefined) {
    const stmt = db.prepare(
      'DELETE FROM activities WHERE date >= ? AND date <= ? AND app_name = ? AND window_title = ?'
    )
    return stmt.run(startDate, endDate, appName, windowTitle).changes
  }
  const stmt = db.prepare('DELETE FROM activities WHERE date >= ? AND date <= ? AND app_name = ?')
  return stmt.run(startDate, endDate, appName).changes
}

export interface ActivitySummary {
  app_name: string
  window_title: string
  total_duration_sec: number
}

export function getTodaySummary(workDay?: string): ActivitySummary[] {
  const db = getDb()
  const date = workDay ?? getCurrentWorkDay()
  const rows = db.prepare(`
    SELECT app_name,
           window_title,
           SUM(duration_sec) as total_duration_sec
    FROM activities
    WHERE date = ?
    GROUP BY app_name, window_title
    ORDER BY total_duration_sec DESC
  `).all(date) as Array<{ app_name: string; window_title: string; total_duration_sec: number }>

  return rows
}

export function getActivitiesForDateRange(startDate: string, endDate: string): ActivitySummary[] {
  const db = getDb()
  const rows = db.prepare(`
    SELECT app_name,
           window_title,
           SUM(duration_sec) as total_duration_sec
    FROM activities
    WHERE date >= ? AND date <= ?
    GROUP BY app_name, window_title
    HAVING SUM(duration_sec) >= 60
    ORDER BY total_duration_sec DESC
  `).all(startDate, endDate) as ActivitySummary[]
  return rows
}

export interface Report {
  id: number
  date: string
  vent_text: string
  style: string
  content: string
  created_at: string
  report_type: 'daily' | 'period'
  start_date: string | null
  end_date: string | null
}

export function saveReport(report: Omit<Report, 'id'>): number {
  const db = getDb()
  const stmt = db.prepare(
    'INSERT INTO reports (date, vent_text, style, content, created_at, report_type, start_date, end_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  )
  const result = stmt.run(
    report.date,
    report.vent_text,
    report.style,
    report.content,
    report.created_at,
    report.report_type ?? 'daily',
    report.start_date ?? null,
    report.end_date ?? null
  )
  return result.lastInsertRowid as number
}

export function getRecentReports(days: number = 7): Report[] {
  const db = getDb()
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - days)
  const cutoffStr = toLocalDateStr(cutoff)
  const stmt = db.prepare(`
    SELECT * FROM reports
    WHERE (report_type = 'daily' AND date >= ?)
       OR report_type = 'period'
    ORDER BY created_at DESC
  `)
  return stmt.all(cutoffStr) as Report[]
}

export function cleanupOldReports(days: number = 7): number {
  const db = getDb()
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - days)
  const cutoffStr = toLocalDateStr(cutoff)
  const stmt = db.prepare("DELETE FROM reports WHERE date < ? AND report_type = 'daily'")
  const result = stmt.run(cutoffStr)
  return result.changes
}

/** 清理超过保留天数的活动轨迹，防止数据库无限膨胀 */
export function cleanupOldActivities(days: number = 30): number {
  const db = getDb()
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - days)
  const cutoffStr = toLocalDateStr(cutoff)
  const stmt = db.prepare('DELETE FROM activities WHERE date < ?')
  const result = stmt.run(cutoffStr)
  return result.changes
}

export function deleteReport(id: number): boolean {
  const db = getDb()
  const result = db.prepare('DELETE FROM reports WHERE id = ?').run(id)
  return result.changes > 0
}

export function closeDb(): void {
  db?.close()
  db = null
}
