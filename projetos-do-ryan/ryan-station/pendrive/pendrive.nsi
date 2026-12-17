Unicode true
SetCompressor /SOLID lzma
!include "MUI2.nsh"
!include "FileFunc.nsh"
Name "RYAN STATION no Pendrive"
OutFile "Colocar-RYAN-STATION-no-pendrive.exe"
RequestExecutionLevel user
InstallDir ""
!define MUI_ICON "icone.ico"
!define MUI_WELCOMEPAGE_TITLE "RYAN STATION no Pendrive"
!define MUI_WELCOMEPAGE_TEXT "Isto vai copiar o RYAN STATION com todos os jogos para o seu PENDRIVE (precisa de uns 300 MB livres).$\r$\n$\r$\nDepois é só plugar o pendrive em qualquer computador com Windows e clicar 2 vezes em RYAN STATION. Não precisa instalar nada!$\r$\n$\r$\nPlugue o pendrive agora e clique em Avançar."
!define MUI_DIRECTORYPAGE_TEXT_TOP "Escolha o seu PENDRIVE (por exemplo E:\ ou F:\). Se ele já estiver escolhido abaixo, é só clicar em Copiar."
!define MUI_DIRECTORYPAGE_TEXT_DESTINATION "Pendrive:"
!define MUI_FINISHPAGE_TITLE "Pronto! O pendrive virou um RYAN STATION"
!define MUI_FINISHPAGE_TEXT "Agora, em qualquer computador:$\r$\n1. Plugue o pendrive$\r$\n2. Abra o pendrive$\r$\n3. Clique 2 vezes em RYAN STATION"
!define MUI_FINISHPAGE_RUN "$INSTDIR\RYAN STATION.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir o RYAN STATION agora (do pendrive)"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_LANGUAGE "PortugueseBR"
LangString ^InstallBtn ${LANG_PORTUGUESEBR} "Copiar"
Function .onInit
  ${GetDrives} "FDD" "AchouPendrive"
FunctionEnd
Function AchouPendrive
  StrCpy $INSTDIR $9
  Push "StopGetDrives"
FunctionEnd
Function .onVerifyInstDir
  StrCmp $INSTDIR "" 0 +2
    Abort
FunctionEnd
Section "RYAN STATION"
  SetOutPath "$INSTDIR"
  File "RYAN STATION.exe"
  File "LEIA-ME.txt"
  File "autorun.inf"
  SetOutPath "$INSTDIR\sistema"
  File /r "sistema\*.*"
  SetFileAttributes "$INSTDIR\sistema" HIDDEN
  SetFileAttributes "$INSTDIR\autorun.inf" HIDDEN
SectionEnd
