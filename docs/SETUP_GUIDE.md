# Setup Guide

## Requirements

| Tool | Version | Check |
| --- | --- | --- |
| JDK | 21 or newer | `java -version` |
| Node.js | 20.9 or newer | `node -v` |

Internet access is needed the first time, to download Maven, Java libraries, npm packages and the Inter font at build time.

## Point JAVA_HOME at the right JDK (Windows)

Computers often have several Java versions, and the Maven wrapper uses `JAVA_HOME`.

```powershell
Get-ChildItem "C:\Program Files\Java"                  # see what is installed
$env:JAVA_HOME = "C:\Program Files\Java\jdk-25"        # this terminal only
```

## Start

Terminal 1:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Terminal 2:

```powershell
cd frontend
npm install
npm run dev
```

Open <http://localhost:3000>.

## Run as packaged builds

```powershell
cd backend
.\mvnw.cmd package
& "$env:JAVA_HOME\bin\java.exe" -jar target\campus-navigator-1.0.0.jar
```

```powershell
cd frontend
npm run build
npm start
```

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `release version 21 not supported` or `UnsupportedClassVersionError` | `JAVA_HOME` or `java` is an older version. See above. |
| "Cannot reach the campus server" | Start the backend, and check that `NEXT_PUBLIC_API_URL` matches its port. |
| Port already in use | Backend: set `PORT`. Frontend: `npm run dev -- -p 3001`, and add that origin to `CORS_ALLOWED_ORIGINS`. |
| Edits to `campus.json` have no effect | Delete `backend/data/campus.json` and restart. |
| `npm` blocked by PowerShell execution policy | Use `npm.cmd` instead. |
