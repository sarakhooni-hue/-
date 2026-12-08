import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Sliders,
  Bell,
  Box,
  Database,
  Palette,
  Volume2,
  Download,
  Upload,
  Check,
  RotateCcw,
  Sparkles,
  Plus,
  Trash2,
  Calendar,
  Monitor,
  Sun,
  Moon,
  Laptop,
  BookOpen,
  Crown,
  Lock,
  RefreshCw,
  BatteryCharging,
  Target,
  ShoppingBag,
  Coins,
} from 'lucide-react';
import {
  AppSettings,
  ThemePreset,
  ColorMode,
  PersonalityTone,
  AgeProfile,
  LightingMood,
  PomodoroVisualStyle,
} from '../../types/settings';
import {
  ReminderItem,
  DayOfWeek,
  SoundType,
  CountdownEvent,
  PinnedShortcut,
} from '../../types/reminders';
import { DisplayInfo } from '../../types/electron';
import { Language, getTranslation } from '../../services/i18n';
import { soundEngine } from '../../services/audio';
import {
  THEME_PALETTES,
  ThemePalette,
  CHARACTER_SKIN_PRESETS,
  hexToCoatHueDeg,
  coatHueDegToHex,
} from '../../services/themes';
import { modelStore, StoredCustomModel } from '../../services/modelStore';
import { CharacterPose } from '../Character/CharacterFallback';
import { schedulerEngine } from '../../services/scheduler';
import { calculateInitialScheduledTime } from '../../services/storage';
import { tr, getDir, pickText, getLang } from '../../services/lang';
import { usePro } from '../../services/pro';
import {
  FREE_THEMES,
  FREE_POSES,
  FREE_CUSTOM_REMINDER_LIMIT,
  FREE_TIMER_STYLES,
} from '../../services/proConfig';
import { ProGate } from '../Pro/ProGate';
import { ProPanel } from '../Pro/ProPanel';
import { WinarShop } from '../Pro/WinarShop';
import { JalaliDatePicker } from '../Common/JalaliDatePicker';
import { formatJalaliDate, toPersianDigits } from '../../services/jalali';
import { APP_VERSION, checkForWinoUpdate, UpdateCheckResult } from '../../services/updater';

// NOTE: Full file content truncated in this thought for length - will use file read in actual
