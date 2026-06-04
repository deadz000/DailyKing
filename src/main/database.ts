import Database from 'better-sqlite3'
import { app } from 'electron'
import path from 'path'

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
      created_at TEXT NOT NULL
    )
  `)

  db.exec(`CREATE INDEX IF NOT EXISTS idx_activities_date ON activities(date)`)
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

export function getTodayActivities(): Activity[] {
  const db = getDb()
  const today = new Date().toISOString().slice(0, 10)
  const stmt = db.prepare('SELECT * FROM activities WHERE date = ? ORDER BY recorded_at ASC')
  return stmt.all(today) as Activity[]
}

export function deleteActivityByApp(date: string, appName: string): number {
  const db = getDb()
  const stmt = db.prepare('DELETE FROM activities WHERE date = ? AND app_name = ?')
  const result = stmt.run(date, appName)
  return result.changes
}

export interface ActivitySummary {
  app_name: string
  total_duration_sec: number
  window_titles: string[]
}

export function getTodaySummary(): ActivitySummary[] {
  const db = getDb()
  const today = new Date().toISOString().slice(0, 10)
  const rows = db.prepare(`
    SELECT app_name,
           SUM(duration_sec) as total_duration_sec,
           GROUP_CONCAT(DISTINCT window_title) as titles
    FROM activities
    WHERE date = ?
    GROUP BY app_name
    ORDER BY total_duration_sec DESC
  `).all(today) as Array<{ app_name: string; total_duration_sec: number; titles: string }>

  return rows.map((row) => ({
    app_name: row.app_name,
    total_duration_sec: row.total_duration_sec,
    window_titles: row.titles ? row.titles.split(',').filter(Boolean) : []
  }))
}

export interface Report {
  id: number
  date: string
  vent_text: string
  style: string
  content: string
  created_at: string
}

export function saveReport(report: Omit<Report, 'id'>): number {
  const db = getDb()
  const stmt = db.prepare(
    'INSERT INTO reports (date, vent_text, style, content, created_at) VALUES (?, ?, ?, ?, ?)'
  )
  const result = stmt.run(report.date, report.vent_text, report.style, report.content, report.created_at)
  return result.lastInsertRowid as number
}

export function getRecentReports(days: number = 7): Report[] {
  const db = getDb()
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - days)
  const cutoffStr = cutoff.toISOString().slice(0, 10)
  const stmt = db.prepare(
    'SELECT * FROM reports WHERE date >= ? ORDER BY created_at DESC'
  )
  return stmt.all(cutoffStr) as Report[]
}

export function cleanupOldReports(days: number = 7): number {
  const db = getDb()
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - days)
  const cutoffStr = cutoff.toISOString().slice(0, 10)
  const stmt = db.prepare('DELETE FROM reports WHERE date < ?')
  const result = stmt.run(cutoffStr)
  return result.changes
}

export function closeDb(): void {
  db?.close()
  db = null
}
