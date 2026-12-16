#!/bin/bash
echo "=== Bridge2AE v1.3 installer (macOS) ==="
DIR="$(cd "$(dirname "$0")" && pwd)"
DEST="$HOME/Library/Application Support/Adobe/CEP/extensions/Bridge2AE"
rm -rf "$DEST"; mkdir -p "$(dirname "$DEST")"; cp -R "$DIR/Bridge2AE" "$DEST"
xattr -dr com.apple.quarantine "$DEST" 2>/dev/null
for v in 9 10 11 12 13 14; do defaults write com.adobe.CSXS.$v PlayerDebugMode 1; done
for d in "$HOME/Library/Preferences/Adobe/After Effects/"2*; do
  [ -d "$d" ] || continue
  mkdir -p "$d/Scripts/Startup" "$d/Scripts/ScriptUI Panels"
  cp "$DIR/AfterEffects/Bridge2AE_Listener.jsx" "$d/Scripts/Startup/"
  cp "$DIR/AfterEffects/Bridge2AE Receiver.jsx" "$d/Scripts/ScriptUI Panels/"
  echo "AE scripts -> $d/Scripts"
done
for a in /Applications/Adobe\ After\ Effects\ *; do
  [ -d "$a/Scripts" ] || continue
  cp "$DIR/AfterEffects/Bridge2AE_Listener.jsx" "$a/Scripts/Startup/" 2>/dev/null
  cp "$DIR/AfterEffects/Bridge2AE Receiver.jsx" "$a/Scripts/ScriptUI Panels/" 2>/dev/null
done
echo "Done. Restart After Effects, Photoshop and Illustrator."
