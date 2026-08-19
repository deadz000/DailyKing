; 牛马日报王 - NSIS 自定义脚本
;
; 1) customCheckAppRunning：覆盖 electron-builder 默认的「检测应用运行」逻辑。
;    默认逻辑在 Windows 10/11 上用 PowerShell 按「安装目录路径前缀」匹配进程，
;    而卸载程序（含被复制到 $INSTDIR\Plugins 下的副本）自身运行在 $INSTDIR 下，
;    会被误判为「应用在运行」，导致安装/卸载时无限提示「无法关闭、请手动关闭后重试」。
;    改为直接按进程名强杀 dailyking.exe，不再弹提示。
;
; 2) customInit：升级/安装前删除「旧版卸载器」文件。
;    旧版卸载器（不含上述修复）在升级时被 electron-builder 复制到 $INSTDIR 下运行，
;    同样触发误判死循环。删除其文件后 uninstallOldVersion 无法启动卸载器，
;    会走模板的 DoesNotExist 分支静默失败并继续安装（用户数据不受影响：不删除 AppData）。

!macro customCheckAppRunning
  nsExec::ExecToLog '"$SYSDIR\cmd.exe" /C taskkill /F /IM dailyking.exe'
!macroend

!macro customInit
  nsExec::ExecToLog '"$SYSDIR\cmd.exe" /C taskkill /F /IM dailyking.exe'
  ; 删除旧版卸载器文件，避免升级流程调用旧版卸载器而死循环
  ReadRegStr $0 HKCU "${INSTALL_REGISTRY_KEY}" "InstallLocation"
  ${if} $0 == ""
    ReadRegStr $0 HKLM "${INSTALL_REGISTRY_KEY}" "InstallLocation"
  ${endIf}
  ${if} $0 != ""
    Delete "$0\Uninstall*.exe"
  ${endIf}
  Delete "$INSTDIR\Uninstall*.exe"
!macroend

!macro customUnInstall
  nsExec::ExecToLog '"$SYSDIR\cmd.exe" /C taskkill /F /IM dailyking.exe'
!macroend
