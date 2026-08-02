@echo off
setlocal EnableExtensions
cd /d "%~dp0"

set "UPDATE_BRANCH=codex/fix-end-ani-001-models"
set "UPDATE_MESSAGE=Update Enderun website"
if /I "%~1"=="--help" goto help
if not "%~1"=="" set "UPDATE_MESSAGE=%~1"

where git >nul 2>nul || goto missing_git
where npm.cmd >nul 2>nul || goto missing_npm

echo [1/6] Running build and tests...
call npm.cmd test || goto failed

for /f "delims=" %%B in ('git branch --show-current') do set "CURRENT_BRANCH=%%B"
if not "%CURRENT_BRANCH%"=="main" goto branch_ready

echo [2/6] Switching from main to %UPDATE_BRANCH%...
git show-ref --verify --quiet "refs/heads/%UPDATE_BRANCH%"
if errorlevel 1 (
  git switch -c "%UPDATE_BRANCH%" || goto failed
) else (
  git switch "%UPDATE_BRANCH%" || goto failed
)

:branch_ready
for /f "delims=" %%B in ('git branch --show-current') do set "CURRENT_BRANCH=%%B"
echo [3/6] Staging tracked files and source changes...
git add -u || goto failed
git add -- UPDATE.cmd app tests || goto failed

git diff --cached --quiet
if not errorlevel 1 goto no_commit

echo [4/6] Creating commit...
git commit -m "%UPDATE_MESSAGE%" || goto failed
goto push

:no_commit
echo [4/6] No new changes to commit.

:push
echo [5/6] Pushing %CURRENT_BRANCH% to GitHub...
git push -u github "%CURRENT_BRANCH%" || goto failed

echo [6/6] Deploying the same commit to the website...
git push sites HEAD:main || goto failed

echo.
echo UPDATE COMPLETED SUCCESSFULLY.
pause
exit /b 0

:missing_git
echo ERROR: Git was not found in PATH.
goto failed_pause

:missing_npm
echo ERROR: npm.cmd was not found in PATH.
goto failed_pause

:help
echo Usage: UPDATE.cmd ["commit message"]
echo Runs tests, commits source changes, pushes GitHub, and deploys Sites.
exit /b 0

:failed
echo.
echo ERROR: Update stopped. Review the command output above.

:failed_pause
pause
exit /b 1
