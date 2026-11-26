import { ChevronDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DatePicker, DatePickerContent, DatePickerNextTrigger,
  DatePickerPrevTrigger, DatePickerTable, DatePickerTableDays,
  DatePickerTrigger, DatePickerValue, DatePickerViewControl,
  DatePickerViewDate, DatePickerWeekDays,
} from "@/components/ui/date-picker";

export default function DateCalender() {
    return (
        <DatePicker>
            <DatePickerTrigger asChild>
                <Button
                    className="w-[212px] h-[50px] justify-between font-normal"
                    variant="outline"
                >
                    <DatePickerValue placeholder="Pick Check-In Date" />
                    <ChevronDownIcon aria-hidden="true" data-icon="inline-end" />
                </Button>
            </DatePickerTrigger>
            <DatePickerContent>
                <DatePickerViewControl>
                    <DatePickerPrevTrigger />
                    <DatePickerViewDate />
                    <DatePickerNextTrigger />
                </DatePickerViewControl>
                <DatePickerTable>
                    <DatePickerWeekDays />
                    <DatePickerTableDays />
                </DatePickerTable>
            </DatePickerContent>
        </DatePicker>
    );
}