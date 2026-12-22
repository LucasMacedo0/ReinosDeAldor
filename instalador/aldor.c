/* Instalador e atalho do Reinos de Aldor para Windows.
   - Aberto pela primeira vez (dos Downloads): instala em %LOCALAPPDATA%\ReinosDeAldor,
     cria atalhos na Área de Trabalho e no Menu Iniciar e registra em "Aplicativos instalados".
   - Aberto pelo atalho: abre o jogo numa janela própria (modo app do Edge, que vem no Windows;
     se não houver Edge, tenta Chrome/Brave e por último o navegador padrão).
   - Com --desinstalar: remove tudo.
   O endereço do jogo é gravado no arquivo pelo servidor na hora do download. */
#ifndef UNICODE
#define UNICODE
#endif
#define _UNICODE
#define COBJMACROS
#include <windows.h>
#include <shlobj.h>
#include <shobjidl.h>
#include <objbase.h>
#include <shellapi.h>
#include <wchar.h>

volatile char URLBUF[300] = "@@ALDOR_URL@@https://reinosdealdor.offlinlevi.workers.dev/";
static const wchar_t *APPNAME = L"Reinos de Aldor";
static int quiet = 0;
static wchar_t url[300], selfPath[MAX_PATH], instDir[MAX_PATH], instExe[MAX_PATH];

static void loadUrl(void) {
  char tmp[300]; int i = 13, j = 0;   /* pula o marcador */
  while (i < 299 && URLBUF[i] && URLBUF[i] != ' ' && j < 280) tmp[j++] = URLBUF[i++];
  tmp[j] = 0; MultiByteToWideChar(CP_UTF8, 0, tmp, -1, url, 300);
  if (wcsncmp(url, L"https://", 8) != 0 && wcsncmp(url, L"http://", 7) != 0) wcscpy(url, L"https://reinosdealdor.offlinlevi.workers.dev/");
}
static int launch(const wchar_t *exe, const wchar_t *args) { return (INT_PTR)ShellExecuteW(NULL, L"open", exe, args, NULL, SW_SHOWNORMAL) > 32; }
static void play(void) {
  wchar_t a[400]; swprintf(a, 400, L"--app=%ls --new-window", url);
  if (launch(L"msedge.exe", a)) return;
  wchar_t p[MAX_PATH]; const wchar_t *edges[] = { L"%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe", L"%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe", L"%LocalAppData%\\Microsoft\\Edge\\Application\\msedge.exe" };
  for (int i = 0; i < 3; i++) { ExpandEnvironmentStringsW(edges[i], p, MAX_PATH); if (GetFileAttributesW(p) != INVALID_FILE_ATTRIBUTES && launch(p, a)) return; }
  if (launch(L"chrome.exe", a) || launch(L"brave.exe", a)) return;
  launch(url, NULL);   /* navegador padrão */
}
static int mkLink(const wchar_t *lnkPath, const wchar_t *target, const wchar_t *args, const wchar_t *desc) {
  IShellLinkW *sl = NULL; IPersistFile *pf = NULL; int ok = 0;
  if (FAILED(CoCreateInstance(&CLSID_ShellLink, NULL, CLSCTX_INPROC_SERVER, &IID_IShellLinkW, (void **)&sl))) return 0;
  IShellLinkW_SetPath(sl, target); IShellLinkW_SetArguments(sl, args); IShellLinkW_SetDescription(sl, desc); IShellLinkW_SetIconLocation(sl, target, 0); IShellLinkW_SetWorkingDirectory(sl, instDir);
  if (SUCCEEDED(IShellLinkW_QueryInterface(sl, &IID_IPersistFile, (void **)&pf))) { ok = SUCCEEDED(IPersistFile_Save(pf, lnkPath, TRUE)); IPersistFile_Release(pf); }
  IShellLinkW_Release(sl); return ok;
}
static void linkPaths(wchar_t *desk, wchar_t *start) {
  wchar_t d[MAX_PATH]; SHGetFolderPathW(NULL, CSIDL_DESKTOPDIRECTORY, NULL, 0, d); swprintf(desk, MAX_PATH, L"%ls\\%ls.lnk", d, APPNAME);
  SHGetFolderPathW(NULL, CSIDL_PROGRAMS, NULL, 0, d); swprintf(start, MAX_PATH, L"%ls\\%ls.lnk", d, APPNAME);
}
static void regUninstall(void) {
  HKEY k; if (RegCreateKeyExW(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\ReinosDeAldor", 0, NULL, 0, KEY_WRITE, NULL, &k, NULL) != ERROR_SUCCESS) return;
  wchar_t un[MAX_PATH + 40]; swprintf(un, MAX_PATH + 40, L"\"%ls\" --desinstalar", instExe);
  RegSetValueExW(k, L"DisplayName", 0, REG_SZ, (BYTE *)APPNAME, (DWORD)((wcslen(APPNAME) + 1) * 2));
  RegSetValueExW(k, L"UninstallString", 0, REG_SZ, (BYTE *)un, (DWORD)((wcslen(un) + 1) * 2));
  RegSetValueExW(k, L"DisplayIcon", 0, REG_SZ, (BYTE *)instExe, (DWORD)((wcslen(instExe) + 1) * 2));
  RegSetValueExW(k, L"Publisher", 0, REG_SZ, (BYTE *)L"Reinos de Aldor", 32);
  RegSetValueExW(k, L"DisplayVersion", 0, REG_SZ, (BYTE *)L"1.0", 8);
  DWORD one = 1; RegSetValueExW(k, L"NoModify", 0, REG_DWORD, (BYTE *)&one, 4); RegSetValueExW(k, L"NoRepair", 0, REG_DWORD, (BYTE *)&one, 4);
  RegCloseKey(k);
}
static void install(void) {
  CreateDirectoryW(instDir, NULL);
  if (!CopyFileW(selfPath, instExe, FALSE) && GetFileAttributesW(instExe) == INVALID_FILE_ATTRIBUTES) { MessageBoxW(NULL, L"Não foi possível instalar o jogo nesta pasta. Tente de novo.", APPNAME, MB_ICONERROR); return; }
  wchar_t desk[MAX_PATH], start[MAX_PATH]; linkPaths(desk, start);
  CoInitialize(NULL); mkLink(desk, instExe, L"", L"Jogar Reinos de Aldor"); mkLink(start, instExe, L"", L"Jogar Reinos de Aldor"); CoUninitialize();
  regUninstall(); SHChangeNotify(SHCNE_ASSOCCHANGED, SHCNF_IDLIST, NULL, NULL);
  if (quiet) return;
  MessageBoxW(NULL, L"Reinos de Aldor foi instalado!\n\nO atalho do jogo está na Área de Trabalho e no Menu Iniciar.\nO jogo vai abrir agora.", APPNAME, MB_ICONINFORMATION);
  play();
}
static void uninstall(void) {
  if (!quiet && MessageBoxW(NULL, L"Remover o Reinos de Aldor deste computador?\n\nSeus personagens continuam salvos na sua conta, no servidor.", APPNAME, MB_YESNO | MB_ICONQUESTION) != IDYES) return;
  wchar_t desk[MAX_PATH], start[MAX_PATH]; linkPaths(desk, start); DeleteFileW(desk); DeleteFileW(start);
  RegDeleteKeyW(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\ReinosDeAldor");
  if (!quiet) MessageBoxW(NULL, L"Reinos de Aldor foi removido.", APPNAME, MB_ICONINFORMATION);
  wchar_t cmd[MAX_PATH * 2]; swprintf(cmd, MAX_PATH * 2, L"/c timeout /t 2 /nobreak >nul & rmdir /s /q \"%ls\"", instDir);   /* apaga a pasta depois que este programa fechar */
  ShellExecuteW(NULL, L"open", L"cmd.exe", cmd, NULL, SW_HIDE);
}
int WINAPI wWinMain(HINSTANCE h, HINSTANCE p, PWSTR cmd, int show) {
  loadUrl(); GetModuleFileNameW(NULL, selfPath, MAX_PATH);
  wchar_t la[MAX_PATH]; SHGetFolderPathW(NULL, CSIDL_LOCAL_APPDATA, NULL, 0, la);
  swprintf(instDir, MAX_PATH, L"%ls\\ReinosDeAldor", la); swprintf(instExe, MAX_PATH, L"%ls\\ReinosDeAldor.exe", instDir);
  quiet = cmd && wcsstr(cmd, L"--silencioso") != NULL;   /* instalação sem janelas (para testes) */
  if (cmd && wcsstr(cmd, L"--desinstalar")) { uninstall(); return 0; }
  if (_wcsicmp(selfPath, instExe) == 0 || (cmd && wcsstr(cmd, L"--jogar"))) { play(); return 0; }
  install(); return 0;
}
