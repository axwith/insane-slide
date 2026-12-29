; The installer keeps a copy of itself (about 110 MB) for auto-update. This app does not use it, so do not leave it behind.
!macro customInstall
  RMDir /r "$LOCALAPPDATA\insane-slide-updater"
!macroend

; Removing the app also removes the saved sign-in. Updating keeps it. Finished decks always stay.
!macro customUnInstall
  RMDir /r "$LOCALAPPDATA\insane-slide-updater"
  ${ifNot} ${isUpdated}
    Delete "$PROFILE\.insane-slide\ai.json"
    RMDir "$PROFILE\.insane-slide"
  ${endIf}
!macroend
