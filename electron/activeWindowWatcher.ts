import { spawn, ChildProcess } from 'child_process';

export type ActiveAppCategory = 'focus' | 'social' | 'neutral';

export interface ActiveWindowState {
  category: ActiveAppCategory;
  appName: string;
  title: string;
  isActiveInput: boolean;
  isMusicPlaying: boolean;
  musicSource?: string;
}

const FOCUS_PROCESSES = new Set([
  'code',
  'code - insiders',
  'cursor',
  'windsurf',
  'devenv',
  'webstorm64',
  'pycharm64',
  'idea64',
  'rider64',
  'clion64',
  'sublime_text',
  'notepad++',
  'obsidian',
  'notion',
  'winword',
  'excel',
  'powerpnt',
  'onenote',
  'figma',
  'photoshop',
  'illustrator',
  'afterfx',
  'premiere',
  'blender',
  'unity',
  'godot',
  'acrobat',
  'acrord32',
  'foxitpdfreader',
  'zotero',
  'anki',
  'windowsterminal',
  'powershell',
  'pwsh',
  'cmd',
]);

const SOCIAL_PROCESSES = new Set([
  'telegram',
  'whatsapp',
  'discord',
  'instagram',
  'tiktok',
]);

const MUSIC_PROCESSES = new Set([
  'spotify',
  'aimp',
  'foobar2000',
  'music.ui',
  'applemusic',
  'itunes',
  'winamp',
  'deezer',
  'tidal',
  'yandexmusic',
  'audacious',
  'clementine',
  'strawberry',
]);

const MUSIC_TITLE_RE =
  /\b(spotify|youtube music|music\.youtube|soundcloud|apple music|radiojavan|castbox|anghami|deezer|tidal|bandcamp|lofi|shazam)\b|♫|🎵|🎶|آهنگ|موزیک|موسیقی|پلی‌لیست/i;

const FOCUS_TITLE_RE =
  /\b(github|gitlab|stackoverflow|developer\.mozilla|mdn|docs\.google|notion|figma|localhost|coursera|udemy|leetcode|codepen|vercel|classroom|maktabkhooneh|faradars|quera|trello|jira|linear)\b|پروژه|کدنویسی|مطالعه|درس|آموزش|جزوه/i;

const SOCIAL_TITLE_RE =
  /\b(instagram|youtube|youtu\.be|tiktok|twitter|x\.com|reddit|twitch|aparat|netflix|sora|reels|shorts)\b|اینستاگرام|یوتیوب|تلگرام|آپارات|تیک‌تاک|اکسپلور/i;

const PS_SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class WinoWinInfo {
  [StructLayout(LayoutKind.Sequential)]
  public struct LASTINPUTINFO {
    public uint cbSize;
    public uint dwTime;
  }
  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")]
  public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")]
  public static extern bool GetLastInputInfo(ref LASTINPUTINFO plii);
}
"@
$smtcManager = $null
try {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
  $null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime]
  $op = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()
  $netTask = $asTaskGeneric.MakeGenericMethod([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]).Invoke($null, @($op))
  $netTask.Wait(1500) | Out-Null
  $smtcManager = $netTask.Result
} catch {
  $smtcManager = $null
}

while ($true) {
  $hwnd = [WinoWinInfo]::GetForegroundWindow()
  $procName = ""
  $winTitle = ""
  if ($hwnd -ne [IntPtr]::Zero) {
    [uint32]$pidOut = 0
    [void][WinoWinInfo]::GetWindowThreadProcessId($hwnd, [ref]$pidOut)
    if ($pidOut -gt 0) {
      $p = [System.Diagnostics.Process]::GetProcessById([int]$pidOut)
      if ($p) { $procName = $p.ProcessName }
    }
    $sb = New-Object System.Text.StringBuilder 256
    [void][WinoWinInfo]::GetWindowText($hwnd, $sb, 256)
    $winTitle = $sb.ToString()
  }
  $lii = New-Object WinoWinInfo+LASTINPUTINFO
  $lii.cbSize = [uint32][System.Runtime.InteropServices.Marshal]::SizeOf($lii)
  $activeInput = 0
  if ([WinoWinInfo]::GetLastInputInfo([ref]$lii)) {
    $tick = [uint32]([Environment]::TickCount -band 0xFFFFFFFF)
    $idle = $tick - $lii.dwTime
    if ($idle -lt 2200) { $activeInput = 1 }
  }
  $musicPlaying = 0
  $musicSrc = ""
  if ($smtcManager -ne $null) {
    try {
      $sessions = $smtcManager.GetSessions()
      foreach ($s in $sessions) {
        $pb = $s.GetPlaybackInfo()
        if ($pb -and $pb.PlaybackStatus.ToString() -eq 'Playing') {
          $musicPlaying = 1
          $musicSrc = ($s.SourceAppUserModelId -replace "[\\r\\n\\t|]+", " ").Trim()
          break
        }
      }
    } catch {}
  }
  if ($musicPlaying -eq 0) {
    try {
      $musicHits = Get-Process | Where-Object {
        $_.MainWindowTitle -and (
          $_.ProcessName -match '^(spotify|aimp|foobar2000|Music\\.UI|AppleMusic|iTunes|Winamp|Deezer|Tidal|YandexMusic)$' -or
          $_.MainWindowTitle -match '(Spotify|YouTube Music|SoundCloud|Apple Music|RadioJavan|Castbox|♫|🎵)'
        )
      } | Select-Object -First 1
      if ($musicHits) {
        $musicPlaying = 1
        $musicSrc = $musicHits.ProcessName
      }
    } catch {}
  }
  $cleanTitle = ($winTitle -replace "[\\r\\n\\t|]+", " ").Trim()
  [Console]::Out.WriteLine("$procName|$activeInput|$musicPlaying|$musicSrc|$cleanTitle")
  [Console]::Out.Flush()
  Start-Sleep -Seconds 3
}
`;

function classifyWindow(procName: string, title: string): ActiveAppCategory {
  const proc = procName.trim().toLowerCase();
  if (!proc || proc === 'wino' || proc === 'electron' || proc === 'explorer' || proc === 'searchhost') {
    return 'neutral';
  }
  if (FOCUS_PROCESSES.has(proc)) return 'focus';
  if (SOCIAL_PROCESSES.has(proc)) return 'social';
  if (SOCIAL_TITLE_RE.test(title)) return 'social';
  if (FOCUS_TITLE_RE.test(title)) return 'focus';
  return 'neutral';
}

let child: ChildProcess | null = null;
let lastKey = '';

export function startActiveWindowWatcher(onChange: (state: ActiveWindowState) => void) {
  if (process.platform !== 'win32' || child) return;

  try {
    const encoded = Buffer.from(PS_SCRIPT, 'utf16le').toString('base64');
    child = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-EncodedCommand', encoded],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }
    );

    let buffer = '';
    child.stdout?.on('data', (chunk: Buffer) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const parts = trimmed.split('|');
        if (parts.length < 3) continue;

        const appName = (parts[0] || '').trim();
        const isActiveInput = (parts[1] || '').trim() === '1';
        let isMusicPlaying = false;
        let musicSource = '';
        let title = '';
        if (parts.length >= 5) {
          isMusicPlaying = (parts[2] || '').trim() === '1';
          musicSource = (parts[3] || '').trim();
          title = parts.slice(4).join('|').trim();
        } else {
          title = parts.slice(2).join('|').trim();
        }
        if (!isMusicPlaying) {
          const procLower = appName.toLowerCase();
          if (MUSIC_PROCESSES.has(procLower) || MUSIC_TITLE_RE.test(title)) {
            isMusicPlaying = true;
            musicSource = appName;
          }
        }
        const category = classifyWindow(appName, title);

        const nextKey = `${category}|${appName.toLowerCase()}|${isActiveInput ? 1 : 0}|${isMusicPlaying ? 1 : 0}`;
        if (nextKey !== lastKey) {
          lastKey = nextKey;
          onChange({ category, appName, title, isActiveInput, isMusicPlaying, musicSource });
        }
      }
    });

    child.on('exit', () => {
      child = null;
    });
    child.on('error', () => {
      child = null;
    });
  } catch {
    child = null;
  }
}

export function stopActiveWindowWatcher() {
  if (child) {
    try {
      child.kill();
    } catch {
      // ignore
    }
    child = null;
  }
  lastKey = '';
}
