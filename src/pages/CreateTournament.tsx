import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Loader2, Calendar as CalendarIcon, Save } from "lucide-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type TournamentForm = {
  name: string;
  location: string;
  rounds: number;
  time_control: string;
  status: "Upcoming" | "In Progress" | "Completed";
};

const CreateTournament = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [startDate, setStartDate] = useState<Date>();
  const [endDate, setEndDate] = useState<Date>();

  const { register, handleSubmit, formState: { errors } } = useForm<TournamentForm>();

  const onSubmit = async (data: TournamentForm) => {
    if (!startDate || !endDate) {
      toast({ title: "Dates missing", description: "Please select start and end dates", variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      const { data: user } = await supabase.auth.getUser();
      
      const { data: tournament, error } = await supabase
        .from("tournaments")
        .insert({
          name: data.name,
          location: data.location,
          rounds: data.rounds,
          time_control: data.time_control,
          status: data.status,
          start_date: format(startDate, "yyyy-MM-dd"),
          end_date: format(endDate, "yyyy-MM-dd"),
          created_by: user.user?.id,
        })
        .select()
        .single();

      if (error) throw error;

      toast({ title: "Success!", description: "Tournament created." });
      // Redirect to the new tournament page
      navigate(`/tournament/${tournament.id}`);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Create New Tournament</h1>
        
        <Card className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label>Tournament Name</Label>
              <Input {...register("name", { required: true })} placeholder="e.g. Summer Open 2025" />
              {errors.name && <span className="text-destructive text-sm">Required</span>}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Location</Label>
                <Input {...register("location", { required: true })} placeholder="City, Country" />
              </div>
              
              <div className="space-y-2">
                <Label>Rounds</Label>
                <Input type="number" {...register("rounds", { required: true, min: 1 })} placeholder="9" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Date</Label>
                <DatePicker date={startDate} setDate={setStartDate} />
              </div>
              <div className="space-y-2">
                <Label>End Date</Label>
                <DatePicker date={endDate} setDate={setEndDate} />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Time Control</Label>
                <Input {...register("time_control")} placeholder="e.g. 90m + 30s" />
              </div>

              <div className="space-y-2">
                <Label>Status</Label>
                <Select onValueChange={(val: any) => register("status").onChange({ target: { value: val, name: "status" } })} defaultValue="Upcoming">
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Upcoming">Upcoming</SelectItem>
                    <SelectItem value="In Progress">In Progress</SelectItem>
                    <SelectItem value="Completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? <Loader2 className="animate-spin mr-2" /> : <Save className="mr-2 h-4 w-4" />}
              Create Tournament
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

// Helper DatePicker Component
function DatePicker({ date, setDate }: { date: Date | undefined, setDate: (d: Date | undefined) => void }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
          <CalendarIcon className="mr-2 h-4 w-4" />
          {date ? format(date, "PPP") : <span>Pick a date</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar mode="single" selected={date} onSelect={setDate} initialFocus />
      </PopoverContent>
    </Popover>
  );
}

export default CreateTournament;