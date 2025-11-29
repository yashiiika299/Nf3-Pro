import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Trophy, Users, Calendar, MapPin, ArrowLeft, Loader2, PlusCircle } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";

const TournamentDetail = () => {
  const { id } = useParams();

  // 1. Fetch Tournament Details
  const { data: tournament, isLoading: isLoadingTournament } = useQuery({
    queryKey: ["tournament", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tournaments")
        .select("*")
        .eq("id", Number(id))
        .single();
      
      if (error) throw error;
      return data;
    },
  });

  // 2. Fetch Games linked to this Tournament
  const { data: games, isLoading: isLoadingGames } = useQuery({
    queryKey: ["tournament-games", id],
    queryFn: async () => {
      // We join the 'players' table twice to get white and black player names
      // Syntax: relationship_name:foreign_key(columns)
      const { data, error } = await supabase
        .from("games")
        .select(`
          *,
          white:players!games_white_player_id_fkey(name, rating),
          black:players!games_black_player_id_fkey(name, rating)
        `)
        .eq("tournament_id", Number(id))
        .order("round_number", { ascending: true });

      if (error) throw error;
      return data;
    },
    enabled: !!id, // Only run if we have an ID
  });

  if (isLoadingTournament || isLoadingGames) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!tournament) {
    return <div className="min-h-screen flex items-center justify-center">Tournament not found</div>;
  }

  // Calculate rounds for the "Rounds" tab view
  const roundsMap = new Map();
  games?.forEach((game) => {
    if (!roundsMap.has(game.round_number)) {
      roundsMap.set(game.round_number, { count: 0, date: game.date });
    }
    roundsMap.get(game.round_number).count++;
  });
  
  const rounds = Array.from(roundsMap.entries()).map(([round, info]) => ({
    round,
    count: info.count,
    date: info.date
  })).sort((a, b) => a.round - b.round);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
        {/* Back Button */}
        <Link to="/tournaments">
          <Button variant="ghost" className="mb-4 sm:mb-6 text-sm sm:text-base">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Tournaments
          </Button>
        </Link>

        {/* Tournament Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-6 mb-4 sm:mb-6">
            <div className="bg-accent/10 p-3 sm:p-4 rounded-lg flex-shrink-0">
              <Trophy className="h-10 sm:h-12 w-10 sm:w-12 text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-2 sm:mb-3 break-words">
                {tournament.name}
              </h1>
              <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:gap-4 text-sm sm:text-base text-muted-foreground">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 flex-shrink-0" />
                  <span className="truncate">{tournament.location}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 flex-shrink-0" />
                  <span className="truncate">
                    {format(new Date(tournament.start_date), "MMM d")} - {format(new Date(tournament.end_date), "MMM d, yyyy")}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 flex-shrink-0" />
                  {/* Static placeholder or calculated from unique player IDs in games */}
                  <span>{games ? new Set(games.map(g => g.white_player_id).concat(games.map(g => g.black_player_id))).size : 0} players</span>
                </div>
              </div>
            </div>
            <Link to={`/upload?tournamentId=${tournament.id}`}>
              <Button className="w-full sm:w-auto text-sm sm:text-base gap-2">
                <PlusCircle className="h-4 w-4" />
                Upload Game
              </Button>
            </Link>
          </div>

          {/* Info Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            <Card className="p-3 sm:p-4">
              <div className="text-xs sm:text-sm text-muted-foreground mb-1">Time Control</div>
              <div className="font-semibold text-sm sm:text-base">{tournament.time_control || "N/A"}</div>
            </Card>
            <Card className="p-3 sm:p-4">
              <div className="text-xs sm:text-sm text-muted-foreground mb-1">Chief Arbiter</div>
              <div className="font-semibold text-sm sm:text-base">{tournament.arbiter || "N/A"}</div>
            </Card>
            <Card className="p-3 sm:p-4">
              <div className="text-xs sm:text-sm text-muted-foreground mb-1">Status</div>
              <div className="font-semibold text-sm sm:text-base text-accent">{tournament.status}</div>
            </Card>
          </div>
        </div>

        {/* Content Tabs */}
        <Tabs defaultValue="games" className="w-full">
          <TabsList className="mb-4 sm:mb-6 w-full overflow-x-auto">
            <TabsTrigger value="games" className="text-xs sm:text-sm">All Games</TabsTrigger>
            <TabsTrigger value="rounds" className="text-xs sm:text-sm">Rounds</TabsTrigger>
            <TabsTrigger value="standings" className="text-xs sm:text-sm">Standings</TabsTrigger>
          </TabsList>

          <TabsContent value="rounds">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {rounds.length === 0 ? (
                <div className="col-span-full text-center text-muted-foreground py-8">No rounds data available yet.</div>
              ) : (
                rounds.map((r) => (
                  <Card key={r.round} className="p-4 sm:p-6 hover:shadow-lg transition-shadow">
                    <h3 className="text-lg sm:text-xl font-semibold mb-2">Round {r.round}</h3>
                    <div className="text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-3">
                      {r.date ? format(new Date(r.date), "MMMM d, yyyy") : "Date N/A"}
                    </div>
                    <div className="text-sm sm:text-base">{r.count} games played</div>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="games">
            <Card className="p-4 sm:p-6">
              <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">Tournament Games</h3>
              <div className="space-y-2 sm:space-y-3">
                {games?.length === 0 ? (
                  <div className="text-center py-4 text-muted-foreground">No games uploaded yet.</div>
                ) : (
                  games?.map((game: any) => (
                    <Link key={game.id} to={`/game/${game.id}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 hover:bg-muted/50 rounded-lg transition-colors cursor-pointer gap-2 border border-transparent hover:border-border">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm sm:text-base truncate">
                            <span className="text-wood font-semibold">{game.white?.name}</span> 
                            <span className="mx-2 text-muted-foreground text-xs">vs</span> 
                            <span className="text-primary font-semibold">{game.black?.name}</span>
                          </div>
                          <div className="text-xs sm:text-sm text-muted-foreground mt-1">
                            Round {game.round_number} • {game.date ? format(new Date(game.date), "MMM d") : ""}
                          </div>
                        </div>
                        <div className="font-mono font-semibold text-sm sm:text-base bg-muted px-3 py-1 rounded">
                          {game.result}
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="standings">
            <Card className="p-4 sm:p-6">
              <h3 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">Current Standings</h3>
              <div className="text-sm sm:text-base text-muted-foreground text-center py-8">
                Standings calculation coming soon in the next update.
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default TournamentDetail;