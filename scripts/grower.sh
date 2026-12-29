#!/bin/zsh
# Runs grow.mjs in the background whenever the Mac is awake, on battery or mains. Usage: grower.sh start|stop|status
set -e
label=dev.suri.updraft-grower
plist=~/Library/LaunchAgents/$label.plist
log=~/Library/Logs/updraft-grower.log
root=${0:A:h:h}
case $1 in
  start)
    cat > $plist <<X
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$label</string>
  <key>ProgramArguments</key><array><string>$(node -p process.execPath)</string><string>$root/scripts/grow.mjs</string></array>
  <key>EnvironmentVariables</key><dict><key>PATH</key><string>$HOME/.homebrew/bin:/usr/local/bin:/usr/bin:/bin</string></dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>ThrottleInterval</key><integer>60</integer>
  <key>Nice</key><integer>10</integer>
  <key>StandardOutPath</key><string>$log</string>
  <key>StandardErrorPath</key><string>$log</string>
</dict></plist>
X
    launchctl bootout gui/$UID/$label 2>/dev/null || true
    sleep 1
    launchctl bootstrap gui/$UID $plist
    echo "Started. It also starts at login. Log: $log" ;;
  stop)
    launchctl bootout gui/$UID/$label || true
    rm -f $plist
    echo "Stopped. It will not start again until you run: grower.sh start" ;;
  status)
    launchctl print gui/$UID/$label 2>/dev/null | grep -E '^\s(state|runs|last exit code)' || echo "Not running"
    tail -n 8 $log 2>/dev/null | cut -c1-300 ;;
  *) echo "Usage: grower.sh start|stop|status"; exit 1 ;;
esac
