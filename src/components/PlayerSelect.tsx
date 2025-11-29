import { useState, useEffect } from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { supabase } from "@/integrations/supabase/client";

interface PlayerSelectProps {
  label: string;
  value: number | null;
  onChange: (value: number) => void;
  excludeId?: number | null;
}

export function PlayerSelect({ label, value, onChange, excludeId }: PlayerSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  // Search players in Supabase
  const { data: players } = useQuery({
    queryKey: ["players-search", search],
    queryFn: async () => {
      const { data } = await supabase
        .from("players")
        .select("id, name, rating")
        .ilike("name", `%${search}%`)
        .limit(10);
      return data || [];
    },
    // Keep previous data while fetching new results to avoid flicker
    placeholderData: (prev) => prev,
  });

  const selectedPlayer = players?.find((p) => p.id === value);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium">{label}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between">
            {value && selectedPlayer
              ? `${selectedPlayer.name} (ID: ${selectedPlayer.id})`
              : "Select player..."}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[300px] p-0">
          <Command shouldFilter={false}> {/* We do server-side filtering */}
            <CommandInput 
              placeholder="Search player name..." 
              value={search}
              onValueChange={setSearch} 
            />
            <CommandList>
              <CommandEmpty>No player found.</CommandEmpty>
              <CommandGroup>
                {players?.map((player) => (
                  <CommandItem
                    key={player.id}
                    value={player.name}
                    disabled={player.id === excludeId}
                    onSelect={() => {
                      onChange(player.id);
                      setOpen(false);
                    }}
                  >
                    <Check className={cn("mr-2 h-4 w-4", value === player.id ? "opacity-100" : "opacity-0")} />
                    <div className="flex flex-col">
                      <span>{player.name}</span>
                      <span className="text-xs text-muted-foreground">Rating: {player.rating} • (ID: {player.id})</span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}