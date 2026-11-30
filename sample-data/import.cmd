@echo off
rem Imports the sample data into a local MongoDB (drops existing collections first).
rem Usage: import.cmd [mongodb-uri]   default: mongodb://localhost:27017/study-cards
setlocal
set "URI=%~1"
if "%URI%"=="" set "URI=mongodb://localhost:27017/study-cards"
cd /d "%~dp0"
for %%f in (*.json) do (
  mongoimport --uri "%URI%" --collection "%%~nf" --file "%%f" --jsonArray --drop || exit /b 1
)
