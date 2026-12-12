/* RyanOS.exe: fica na frente do pendrive e abre o programa que está em
   RyanOS\windows\RyanOS.exe (assim a frente do pendrive fica arrumada).
   Compilar (no Linux): x86_64-w64-mingw32-gcc -municode -mwindows -Os -s RyanOS.c recursos.o -o RyanOS.exe */
#include <windows.h>
#include <wchar.h>

int WINAPI wWinMain(HINSTANCE inst, HINSTANCE ant, PWSTR linha, int mostrar) {
  (void)inst; (void)ant; (void)linha; (void)mostrar;
  wchar_t eu[32768], pasta[32768], alvo[32768], cmd[32800];
  DWORD n = GetModuleFileNameW(NULL, eu, 32768);
  if (n == 0 || n >= 32768) return 1;
  wchar_t *barra = wcsrchr(eu, L'\\');
  if (barra) *barra = 0;
  swprintf(pasta, 32768, L"%ls\\RyanOS\\windows", eu);
  swprintf(alvo, 32768, L"%ls\\RyanOS.exe", pasta);
  if (GetFileAttributesW(alvo) == INVALID_FILE_ATTRIBUTES) {
    MessageBoxW(NULL, L"Não achei o programa em RyanOS\\windows.\n\nCopie a pasta RyanOS inteira para o pendrive, junto com este arquivo.", L"Ryan OS", MB_ICONWARNING | MB_OK);
    return 1;
  }
  swprintf(cmd, 32800, L"\"%ls\"", alvo);
  STARTUPINFOW si; PROCESS_INFORMATION pi;
  ZeroMemory(&si, sizeof si); si.cb = sizeof si; ZeroMemory(&pi, sizeof pi);
  if (!CreateProcessW(alvo, cmd, NULL, NULL, FALSE, 0, NULL, pasta, &si, &pi)) {
    MessageBoxW(NULL, L"O Ryan OS não conseguiu abrir. Tente de novo.", L"Ryan OS", MB_ICONERROR | MB_OK);
    return 1;
  }
  CloseHandle(pi.hThread); CloseHandle(pi.hProcess);
  return 0;
}
