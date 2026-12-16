; Policy repository - Windows installer.
; Installs for the current user only (no admin needed) and adds Start menu and
; desktop shortcuts that open the web app in its own window using Microsoft Edge
; (or Google Chrome). The app always loads from https://kshitijrmbj-eng.github.io
; so Google sign-in keeps working and updates arrive by themselves.

Unicode true
!define APPNAME "Policy repository"
!define URL "https://kshitijrmbj-eng.github.io/"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\PolicyRepository"
!ifndef VERSION
  !define VERSION "1.0.0"
!endif

Name "${APPNAME}"
OutFile "PolicyRepositorySetup.exe"
InstallDir "$LOCALAPPDATA\PolicyRepository"
RequestExecutionLevel user
Icon "app.ico"
UninstallIcon "app.ico"
SetCompressor /SOLID lzma
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "FileDescription" "${APPNAME} installer"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "kshitijrmbj-eng"

!include "MUI2.nsh"
!define MUI_ICON "app.ico"
!define MUI_UNICON "app.ico"
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "Open Policy repository now"
!define MUI_FINISHPAGE_RUN_FUNCTION OpenApp
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Var Browser

; Find Edge (built into Windows 10/11), else Chrome.
Function FindBrowser
  ReadRegStr $Browser HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe" ""
  StrCmp $Browser "" 0 found
  ReadRegStr $Browser HKCU "Software\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe" ""
  StrCmp $Browser "" 0 found
  StrCpy $Browser "$PROGRAMFILES32\Microsoft\Edge\Application\msedge.exe"
  IfFileExists $Browser found
  StrCpy $Browser "$PROGRAMFILES64\Microsoft\Edge\Application\msedge.exe"
  IfFileExists $Browser found
  ReadRegStr $Browser HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" ""
  StrCmp $Browser "" 0 found
  ReadRegStr $Browser HKCU "Software\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" ""
  StrCmp $Browser "" 0 found
  StrCpy $Browser "$PROGRAMFILES64\Google\Chrome\Application\chrome.exe"
  IfFileExists $Browser found
  StrCpy $Browser "$PROGRAMFILES32\Google\Chrome\Application\chrome.exe"
  IfFileExists $Browser found
  MessageBox MB_ICONSTOP "Microsoft Edge or Google Chrome is needed. Install one of them and run this setup again."
  Abort
  found:
FunctionEnd

Function OpenApp
  Exec '"$Browser" --app=${URL}'
FunctionEnd

Section "Install"
  Call FindBrowser
  SetOutPath "$INSTDIR"
  File "app.ico"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortCut "$SMPROGRAMS\${APPNAME}.lnk" "$Browser" "--app=${URL}" "$INSTDIR\app.ico" 0
  CreateShortCut "$DESKTOP\${APPNAME}.lnk" "$Browser" "--app=${URL}" "$INSTDIR\app.ico" 0
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "kshitijrmbj-eng"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\app.ico"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$SMPROGRAMS\${APPNAME}.lnk"
  Delete "$DESKTOP\${APPNAME}.lnk"
  Delete "$INSTDIR\app.ico"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${UNKEY}"
SectionEnd
