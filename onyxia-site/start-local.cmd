@echo off
title Onyxia - Local WebGL Server
python "%~dp0serve.py"
if errorlevel 1 pause
