import { OptionsModel } from '#lib/utils/models.js';
import { getter, options, type OptionsInput } from '#lib/utils/options.js';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

type MonthModelOptions = {
  date: Temporal.PlainDate | undefined;
  onUpdate: (date: Temporal.PlainDate) => void;
};

type DateModelOptions = {
  date: Temporal.PlainDate;
  today: Temporal.PlainDate;
  selected: Temporal.PlainDate | undefined;
  onSelect: () => void;
  isCurrent: boolean;
  isFocusable: boolean;
};

export class DateModel extends OptionsModel<DateModelOptions> {
  protected readonly meta = this.defineMeta({ serialized: ['formattedDate'] });

  readonly date = $derived.by(() => this.opts.date);
  readonly formattedDate = $derived.by(() => this.date.toJSON());
  private readonly today = $derived.by(() => this.opts.today);
  readonly isCurrent = $derived.by(() => this.opts.isCurrent);
  /** Whether it's the one day that Tab goes to: the arrow keys move between the rest. */
  readonly isFocusable = $derived.by(() => this.opts.isFocusable);
  readonly day = $derived.by(() => this.date.day);
  readonly isToday = $derived.by(() => this.date.equals(this.today));

  readonly isSelected = $derived.by(() => {
    const selected = this.opts.selected;
    if (selected) {
      return this.date.equals(selected);
    }
    return false;
  });

  readonly onSelect = () => this.opts.onSelect();
}

const createDateModel = (opts: OptionsInput<DateModelOptions>) => {
  return new DateModel(opts);
};

export class MonthModel extends OptionsModel<MonthModelOptions> {
  private readonly today = $derived(Temporal.Now.plainDateISO());
  private readonly selected = $derived.by(() => this.opts.date);
  private readonly date = $derived.by(() => this.selected ?? this.today);
  private month = $derived.by(() => this.date.month);
  private year = $derived.by(() => this.date.year);
  readonly name = $derived.by(() => MONTHS[this.month]);

  readonly years = $derived.by(() => {
    const current = $derived(this.year);
    const items = $derived.by(() => {
      const items: { year: number; label: string }[] = [];
      for (let year = current - 5; year <= current + 5; year++) {
        items.push({ year, label: String(year) });
      }
      return items;
    });
    const selected = $derived(items.find((item) => item.year === current)!);
    const onSelect = (item: (typeof items)[number] | undefined) => {
      if (item) {
        this.year = item.year;
      }
    };
    return options({
      items: getter(() => items),
      selected: getter(() => selected),
      onSelect,
      isRequired: true,
    });
  });

  readonly months = $derived.by(() => {
    const current = $derived(this.month);
    const items = $derived.by(() => {
      const items: { month: number; label: string }[] = [];
      for (let month = 1; month <= 12; month++) {
        items.push({ label: MONTHS[month - 1], month });
      }
      return items;
    });
    const selected = $derived(items.find((item) => item.month === current)!);
    const onSelect = (item: (typeof items)[number] | undefined) => {
      if (item) {
        this.month = item.month;
      }
    };

    const delta = (months: number) => {
      const { year, month } = Temporal.PlainDate.from({
        year: this.year,
        month: this.month,
        day: 1,
      }).add({
        months,
      });

      this.year = year;
      this.month = month;
    };

    const prev = () => {
      return delta(-1);
    };
    const next = () => {
      return delta(+1);
    };

    return options({
      items: getter(() => items),
      selected: getter(() => selected),
      onSelect,
      prev,
      next,
      isRequired: true,
    });
  });

  private readonly firstDay = $derived.by(() => {
    const { year, month } = this;
    return Temporal.PlainDate.from({ year, month, day: 1 });
  });

  // The day the keyboard moved to last
  private moved = $state<Temporal.PlainDate>();

  // Of the days in the month shown, the one the keyboard moved to, else the selected one, today or the first
  private readonly focusable = $derived.by(() => {
    const { year, month, moved, selected, today, firstDay } = this;
    const isShown = (date?: Temporal.PlainDate) => date?.year === year && date.month === month;
    return [moved, selected, today].find(isShown) ?? firstDay;
  });

  /** The day a key moves to from the focusable one: by a day, a week or a month, or to either end of its week. */
  readonly dateFor = (key: string) => {
    const date = this.focusable;
    switch (key) {
      case 'ArrowLeft':
        return date.subtract({ days: 1 });
      case 'ArrowRight':
        return date.add({ days: 1 });
      case 'ArrowUp':
        return date.subtract({ weeks: 1 });
      case 'ArrowDown':
        return date.add({ weeks: 1 });
      case 'Home':
        return date.subtract({ days: date.dayOfWeek - 1 });
      case 'End':
        return date.add({ days: 7 - date.dayOfWeek });
      case 'PageUp':
        return date.subtract({ months: 1 });
      case 'PageDown':
        return date.add({ months: 1 });
    }
  };

  /** Makes `date` the focusable day, and shows its month. */
  readonly moveTo = (date: Temporal.PlainDate) => {
    this.moved = date;
    this.year = date.year;
    this.month = date.month;
  };

  readonly days = $derived.by(() => {
    const { date } = this;
    const columns = [];
    const dayOfWeek = date.dayOfWeek;
    const days = date.subtract({ days: dayOfWeek - 1 });
    for (let i = 0; i < 7; i++) {
      const day = days.add({ days: i });
      columns.push(DAYS[day.dayOfWeek - 1]);
    }
    return columns;
  });

  readonly grid = $derived.by(() => {
    const { year, month, firstDay, today, selected } = this;
    const daysInMonth = firstDay.daysInMonth;
    const startDayOfWeek = firstDay.dayOfWeek;
    const prevMonth = firstDay.subtract({ months: 1 });
    const prevMonthDays = prevMonth.daysInMonth;
    const leadingDaysCount = startDayOfWeek - 1;

    const grid: DateModel[] = [];
    const push = (date: Temporal.PlainDate) => {
      const onSelect = () => {
        return this.opts.onUpdate(date);
      };
      const isCurrent = getter(() => date.year === year && date.month === month);
      const isFocusable = getter(() => date.equals(this.focusable));
      grid.push(createDateModel({ date, today, selected, onSelect, isCurrent, isFocusable }));
    };

    {
      for (let i = leadingDaysCount - 1; i >= 0; i--) {
        const { year, month } = prevMonth;
        const day = prevMonthDays - i;
        push(Temporal.PlainDate.from({ year, month, day }));
      }
    }
    {
      for (let day = 1; day <= daysInMonth; day++) {
        push(Temporal.PlainDate.from({ year, month, day }));
      }
    }
    {
      const remainingCells = 42 - grid.length;
      const nextMonth = firstDay.add({ months: 1 });
      const { year, month } = nextMonth;
      for (let day = 1; day <= remainingCells; day++) {
        push(Temporal.PlainDate.from({ year, month, day }));
      }
    }
    return grid;
  });
}

export const createMonth = (opts: OptionsInput<MonthModelOptions>) => {
  return new MonthModel(opts);
};
