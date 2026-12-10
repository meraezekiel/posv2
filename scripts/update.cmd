@echo off
rem Publish the app's JS to phones on the preview channel.  Usage: scripts\update "what changed"
npx eas-cli update --channel preview --platform android --environment preview --non-interactive --message %*
