# Controls one viewer window that Mission Control started: open | state | show | full | hide | close.
# Only Windows' own parts are used. A process is touched only if its id, name and start time all match.
param([string]$Action, [string]$File, [string]$Argument, [int]$Id, [string]$Started)
$ErrorActionPreference = 'Stop'
try {
  if ($Action -eq 'open') {
    $p = Start-Process -FilePath $File -ArgumentList $Argument -PassThru
    "$($p.Id) $($p.StartTime.Ticks)"
    exit 0
  }
  $name = [IO.Path]::GetFileNameWithoutExtension($File)
  $p = Get-Process -Id $Id -ErrorAction SilentlyContinue
  if (-not $p -or $p.ProcessName -ne $name -or "$($p.StartTime.Ticks)" -ne $Started) { 'gone'; exit 0 }
  if ($Action -eq 'state') { 'open'; exit 0 }
  if ($Action -eq 'close') { Stop-Process -Id $Id -Force; 'gone'; exit 0 }
  if ($p.MainWindowHandle -eq 0) { throw "Its window isn't ready yet." }

  Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms
  $el = [System.Windows.Automation.AutomationElement]::FromHandle($p.MainWindowHandle)
  $win = $el.GetCurrentPattern([System.Windows.Automation.WindowPattern]::Pattern)
  $vnc = $name -eq 'tvnviewer'
  if ($Action -eq 'hide' -and $win.Current.WindowVisualState -eq 'Minimized') { 'open'; exit 0 }

  if ($win.Current.WindowVisualState -eq 'Minimized') { $win.SetWindowVisualState('Normal') }
  if ($Action -ne 'hide') { [void](New-Object -ComObject WScript.Shell).AppActivate($Id) }
  # TightVNC's full screen reads as maximized, but is exactly the size of the screen.
  function Test-Full {
    $r = $el.Current.BoundingRectangle
    $s = [System.Windows.Forms.Screen]::FromHandle($p.MainWindowHandle).Bounds
    $r.X -eq $s.X -and $r.Y -eq $s.Y -and $r.Width -eq $s.Width -and $r.Height -eq $s.Height
  }
  for ($i = 0; $i -lt 40 -and $win.Current.WindowVisualState -eq 'Minimized'; $i++) { Start-Sleep -Milliseconds 25 }
  # Minimized straight from full screen, TightVNC comes back confused: leave full screen first.
  if ($vnc) {
    $want = $Action -eq 'full'
    if ((Test-Full) -ne $want) {
      [void](New-Object -ComObject WScript.Shell).AppActivate($Id)
      # Its shortcut, and only once the viewer really has the keyboard.
      $mine = $false
      for ($i = 0; $i -lt 20 -and -not $mine; $i++) {
        $mine = [System.Windows.Automation.AutomationElement]::FocusedElement.Current.ProcessId -eq $Id
        if (-not $mine) { Start-Sleep -Milliseconds 50 }
      }
      if (-not $mine) { throw 'Click the session window, then press Ctrl+Alt+Shift+F.' }
      # Minimized from full screen, it still thinks it is full: the first press only resets that.
      for ($try = 0; $try -lt 2 -and (Test-Full) -ne $want; $try++) {
        [System.Windows.Forms.SendKeys]::SendWait('^%+f')
        for ($i = 0; $i -lt 30 -and (Test-Full) -ne $want; $i++) { Start-Sleep -Milliseconds 25 }
      }
      if ((Test-Full) -ne $want) { throw 'TightVNC did not switch. Click its window, then press Ctrl+Alt+Shift+F.' }
    }
  } elseif ($Action -eq 'hide') { }
  elseif ($Action -eq 'full') { $win.SetWindowVisualState('Maximized') }
  elseif ($win.Current.WindowVisualState -eq 'Maximized') { $win.SetWindowVisualState('Normal') }
  if ($Action -eq 'hide') { $win.SetWindowVisualState('Minimized') }
  'open'
} catch { [Console]::Error.Write($_.Exception.Message); exit 1 }
