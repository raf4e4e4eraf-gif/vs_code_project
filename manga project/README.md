# Manga-Bibliothek

Eine schlanke Webapp für eine lokale Manga-Bibliothek.

## Funktionen

- Suche nach einem Manga-Namen und füge ihn der Bibliothek hinzu.
- Aktualisiere vorhandene Mangas über MangaDex und ergänze neue Bände automatisch.
- Markiere jeden Band mit einer Checkbox, ob du ihn besitzt.
- Horizontal scrollbare Band-Ansicht, damit viele Bände gut lesbar sind.
- Daten werden lokal im Browser gespeichert (`localStorage`).

## Lokales Ausführen

Auf dieser Windows-Maschine gibt es keine Python- oder Node-Installation, daher startet die App über das mitgelieferte PowerShell-Skript:

```powershell
cd "c:/Users/35266/Documents/vs_code_project/manga project"
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```

Danach die App unter `http://localhost:8000` öffnen.

## GitHub-Repository

Initialisiere lokal ein Git-Repository und lege das Remote-Repository auf GitHub an:

```bash
cd "c:/Users/35266/Documents/vs_code_project/manga project"
git init
git add .
git commit -m "Initial commit"
git branch -M main
```

Dann `git remote add origin <dein-github-url>` und `git push -u origin main` ausführen.
