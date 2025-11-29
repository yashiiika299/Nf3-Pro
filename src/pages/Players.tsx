import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, UserPlus, Users, Loader2 } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const Players = () => {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: players, isLoading } = useQuery({
    queryKey: ["players-list", searchQuery],
    queryFn: async () => {
      let query = supabase
        .from("players")
        .select("*")
        .order("rating", { ascending: false });

      if (searchQuery) {
        query = query.ilike("name", `%${searchQuery}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
        {/* Header */}
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold mb-2">Players</h1>
            <p className="text-sm sm:text-base text-muted-foreground">Global player database</p>
          </div>
          <Link to="/players/new">
            <Button className="w-full sm:w-auto">
              <UserPlus className="mr-2 h-4 w-4" />
              Add New Player
            </Button>
          </Link>
        </div>

        {/* Search */}
        <div className="mb-6 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search players by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12"
          />
        </div>

        {/* List */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-accent" />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {players?.map((player) => (
              <Link key={player.id} to={`/player/${player.id}`}>
                <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer border-muted hover:border-accent flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-secondary flex items-center justify-center text-lg font-bold text-secondary-foreground">
                    {player.name.charAt(0)}
                  </div>
                  <div>
                    <div className="font-semibold truncate">{player.name}</div>
                    <div className="text-sm text-muted-foreground">Rating: {player.rating}</div>
                    <div className="text-xs text-muted-foreground truncate">{player.country || "Unknown"}</div>
                  </div>
                </Card>
              </Link>
            ))}
            {players?.length === 0 && (
              <div className="col-span-full text-center py-12 text-muted-foreground">
                No players found. <Link to="/players/new" className="text-primary hover:underline">Add one?</Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Players;