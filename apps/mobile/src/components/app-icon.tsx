import {
  ALargeSmall,
  Calendar,
  CalendarDays,
  ChartColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleQuestionMark,
  CircleX,
  Clock3,
  Delete,
  Ellipsis,
  FileText,
  Hand,
  History,
  Hourglass,
  House,
  Info,
  Landmark,
  Lightbulb,
  List,
  ListFilter,
  LogOut,
  MessageCircle,
  Pencil,
  RotateCcw,
  Store,
  Tag,
  Timer,
  TimerOff,
  TriangleAlert,
  WifiOff,
  X,
} from 'lucide-react-native';
import type { ColorValue } from 'react-native';

const glyphs = {
  'a-large-small': ALargeSmall,
  calendar: Calendar,
  'calendar-days': CalendarDays,
  'chart-column': ChartColumn,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'circle-check': CircleCheck,
  'circle-question-mark': CircleQuestionMark,
  'circle-x': CircleX,
  'clock-3': Clock3,
  delete: Delete,
  ellipsis: Ellipsis,
  'file-text': FileText,
  hand: Hand,
  history: History,
  hourglass: Hourglass,
  house: House,
  info: Info,
  landmark: Landmark,
  lightbulb: Lightbulb,
  list: List,
  'list-filter': ListFilter,
  'log-out': LogOut,
  'message-circle': MessageCircle,
  pencil: Pencil,
  'rotate-ccw': RotateCcw,
  store: Store,
  tag: Tag,
  timer: Timer,
  'timer-off': TimerOff,
  'triangle-alert': TriangleAlert,
  'wifi-off': WifiOff,
  x: X,
};

export type IconName = keyof typeof glyphs;

type AppIconProps = {
  testID?: string;
  name: IconName;
  size: number;
  color: ColorValue;
};

export const AppIcon = ({ testID, name, size, color }: AppIconProps) => {
  const Glyph = glyphs[name];
  return (
    <Glyph
      testID={testID}
      size={size}
      color={color}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    />
  );
};
