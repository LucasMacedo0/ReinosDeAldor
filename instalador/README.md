# Instalador do Windows

`aldor.c` vira o `ReinosDeAldor.exe` (instalador e atalho ao mesmo tempo).
O servidor (`/api/instalador`) grava o endereço do jogo dentro do arquivo na hora do download.

Para gerar de novo (Linux com mingw-w64):

    x86_64-w64-mingw32-windres aldor.rc -O coff -o aldor.res
    x86_64-w64-mingw32-gcc -O2 -s -municode -mwindows aldor.c aldor.res -o ReinosDeAldor.exe -lole32 -luuid -lshell32 -ladvapi32
    cp ReinosDeAldor.exe ../public/downloads/ReinosDeAldor-base.exe
