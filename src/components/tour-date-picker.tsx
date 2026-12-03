import { format, isValid, parseISO } from "date-fns";
import { ko } from "date-fns/locale";
import { CalendarDays, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

function selectedDate(value: string) {
  if (!value) return undefined;
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : undefined;
}

export function TourDatePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const selected = selectedDate(value);

  return (
    <div className="flex gap-1.5 sm:w-56">
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="min-w-0 flex-1 justify-start bg-card font-medium tabular-nums"
          >
            <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
            <span
              className={selected ? "truncate text-foreground" : "truncate text-muted-foreground"}
            >
              {selected ? format(selected, "yyyy.MM.dd (EEE)", { locale: ko }) : "출발일 전체"}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={selected}
            onSelect={(date) => onChange(date ? format(date, "yyyy-MM-dd") : "")}
            locale={ko}
            className="pointer-events-auto p-3"
          />
        </PopoverContent>
      </Popover>
      {selected && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onChange("")}
          aria-label="선택한 날짜 지우기"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
