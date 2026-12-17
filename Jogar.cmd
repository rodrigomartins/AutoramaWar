@echo off
setlocal
cd /d "%~dp0"
title AutoramaWar - Ashford
python jogar.py
if errorlevel 1 pause
