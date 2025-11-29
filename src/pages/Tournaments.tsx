import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, Trophy, Users, Calendar, Loader2 } from "lucide-react";
import { format } from "date-fns";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const Tournaments = () => {
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch tournaments from Supabase
  const { data: tournaments, isLoading, error } = useQuery({
    queryKey: ["tournaments"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tournaments")
        .select("*")
        .order("start_date", { ascending: false });
      
      if (error) throw error;
      return data;
    },
  });

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case "Completed":
        return "text-muted-foreground";
      case "In Progress":
        return "text-accent";
      case "Upcoming":
        return "text-wood";
      default:
        return "text-foreground";
    }
  };

  // Client-side filtering
  const filteredTournaments = tournaments?.filter((t) =>
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.location.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold mb-2">Tournaments</h1>
            <p className="text-sm sm:text-base text-muted-foreground">Browse all chess tournaments</p>
          </div>
          <Link to="/tournaments/new">
            <Button className="w-full sm:w-auto">
              <Trophy className="mr-2 h-4 w-4" />
              Create Tournament
            </Button>
          </Link>
        </div>

        {/* Search and Filter */}
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row gap-3 sm:gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tournaments..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 text-sm sm:text-base h-10 sm:h-12"
            />
          </div>
          <Button variant="outline" className="w-full sm:w-auto text-sm sm:text-base">Filter</Button>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-accent" />
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center text-destructive py-12">
            Failed to load tournaments. Please try again later.
          </div>
        )}

        {/* Tournament List */}
        <div className="space-y-3 sm:space-y-4">
          {filteredTournaments?.map((tournament) => (
            <Link key={tournament.id} to={`/tournament/${tournament.id}`}>
              <Card className="p-4 sm:p-6 hover:shadow-lg transition-shadow cursor-pointer">
                <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                  <div className="flex gap-3 sm:gap-4 w-full">
                    <div className="bg-accent/10 p-2 sm:p-3 rounded-lg flex-shrink-0">
                      <Trophy className="h-6 sm:h-8 w-6 sm:w-8 text-accent" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg sm:text-xl font-semibold mb-1">{tournament.name}</h3>
                      <p className="text-sm sm:text-base text-muted-foreground mb-2 sm:mb-3 truncate">{tournament.location}</p>
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-6 text-xs sm:text-sm">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <span className="truncate">
                            {format(newZSate(tournament.start_date), "MMM d, yyyy")}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          {/* Note: We currently don't track player count in DB, using rounds as placeholder or static */}
                          <span>{tournament.rounds} Rounds</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className={`font-semibold text-sm sm:text-base whitespace-nowrap ${getStatusColor(tournament.status)}`}>
                    {tournament.status}
                  </div>
                </div>
              </Card>
            </Link>
          ))}
          
          {!isLoading && filteredTournaments?.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No tournaments found matching your search.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Helper for date parsing safely
function newZSate(dateStr: string) {
  return new Date(dateStr);
}

export default Tournaments;