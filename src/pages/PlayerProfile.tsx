import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Trophy, Target, TrendingUp, Loader2, ArrowLeft, MapPin, Calendar } from "lucide-react";
import { format } from "date-fns";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";

const PlayerProfile = () => {
  const { id } = useParams();

  // 1. Fetch Player Details
  const { data: player, isLoading: isLoadingPlayer } = useQuery({
    queryKey: ["player", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("players").select("*").eq("id", Number(id)).single();
      if (error) throw error;
      return data;
    },
  });

  // 2. Fetch All Games for this Player (Joined with Tournament data)
  const { data: games, isLoading: isLoadingGames } = useQuery({
    queryKey: ["player-games", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("games")
        .select(`
          *,
          white:players!games_white_player_id_fkey(name, rating),
          black:players!games_black_player_id_fkey(name, rating),
          tournament:tournaments(id, name, location, start_date)
        `)
        .or(`white_player_id.eq.${id},black_player_id.eq.${id}`)
        .order("date", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  if (isLoadingPlayer || isLoadingGames) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!player) return <div className="p-8 text-center">Player not found</div>;

  // --- Statistics Calculation ---
  let wins = 0, draws = 0, losses = 0;
  // Use a Map to get unique tournaments
  const tournamentsMap = new Map();

  games?.forEach((game: any) => {
    // Stats
    const isWhite = game.white_player_id === Number(id);
    if (game.result === "1-0") isWhite ? wins++ : losses++;
    else if (game.result === "0-1") isWhite ? losses++ : wins++;
    else if (game.result === "1/2-1/2") draws++;

    // Tournaments Attended
    if (game.tournament && !tournamentsMap.has(game.tournament.id)) {
      tournamentsMap.set(game.tournament.id, game.tournament);
    }
  });

  const uniqueTournaments = Array.from(tournamentsMap.values());
  const totalGames = games?.length || 0;
  const winRate = totalGames > 0 ? ((wins / totalGames) * 100).toFixed(1) : "0.0";

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link to="/tournaments">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Tournaments
          </Button>
        </Link>

        {/* Player Header Card */}
        <Card className="p-8 mb-8 border-t-4 border-t-accent shadow-md">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
            <Avatar className="h-32 w-32 border-4 border-background shadow-xl">
              <AvatarFallback className="text-4xl bg-secondary text-secondary-foreground font-bold">
                {player.name.split(' ').map((n: string) => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 text-center md:text-left space-y-4">
              <div>
                <h1 className="text-4xl font-bold">{player.name}</h1>
                <div className="text-muted-foreground flex items-center justify-center md:justify-start gap-2 mt-1">
                  <span className="font-medium text-foreground">Rating: {player.rating}</span>
                  <span>•</span>
                  <span>{player.country || "International"}</span>
                  <span className="text-xs bg-muted px-2 py-0.5 rounded ml-2">ID: {player.id}</span>
                </div>
              </div>
              
              {/* Stats Bar */}
              <div className="flex justify-center md:justify-start gap-1 w-full max-w-md h-12 rounded-lg overflow-hidden bg-muted/20 border">
                {totalGames > 0 ? (
                  <>
                    <div style={{ width: `${(wins / totalGames) * 100}%` }} className="bg-green-500/80 hover:bg-green-500 flex items-center justify-center text-white text-xs font-bold transition-all" title={`${wins} Wins`}>{wins > 0 && `${wins}W`}</div>
                    <div style={{ width: `${(draws / totalGames) * 100}%` }} className="bg-yellow-500/80 hover:bg-yellow-500 flex items-center justify-center text-white text-xs font-bold transition-all" title={`${draws} Draws`}>{draws > 0 && `${draws}D`}</div>
                    <div style={{ width: `${(losses / totalGames) * 100}%` }} className="bg-red-500/80 hover:bg-red-500 flex items-center justify-center text-white text-xs font-bold transition-all" title={`${losses} Losses`}>{losses > 0 && `${losses}L`}</div>
                  </>
                ) : (
                  <div className="w-full flex items-center justify-center text-xs text-muted-foreground">No games played</div>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Info Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="p-6 flex flex-col items-center justify-center text-center hover:bg-accent/5 transition-colors">
            <Trophy className="h-8 w-8 text-accent mb-2" />
            <div className="text-2xl font-bold">{winRate}%</div>
            <div className="text-sm text-muted-foreground">Win Rate</div>
          </Card>
          <Card className="p-6 flex flex-col items-center justify-center text-center hover:bg-accent/5 transition-colors">
            <Target className="h-8 w-8 text-accent mb-2" />
            <div className="text-2xl font-bold">{totalGames}</div>
            <div className="text-sm text-muted-foreground">Total Games</div>
          </Card>
          <Card className="p-6 flex flex-col items-center justify-center text-center hover:bg-accent/5 transition-colors">
            <TrendingUp className="h-8 w-8 text-accent mb-2" />
            <div className="text-2xl font-bold">{uniqueTournaments.length}</div>
            <div className="text-sm text-muted-foreground">Tournaments</div>
          </Card>
        </div>

        {/* Detail Tabs */}
        <Tabs defaultValue="games" className="w-full">
          <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent mb-6 space-x-6">
            <TabsTrigger value="games" className="rounded-none border-b-2 border-transparent data-[state=active]:border-accent data-[state=active]:bg-transparent px-0 py-3">Recent Games</TabsTrigger>
            <TabsTrigger value="tournaments" className="rounded-none border-b-2 border-transparent data-[state=active]:border-accent data-[state=active]:bg-transparent px-0 py-3">Tournaments Attended</TabsTrigger>
          </TabsList>

          <TabsContent value="games" className="space-y-4">
            {games?.map((game: any) => {
              const isWhite = game.white_player_id === Number(id);
              const opponent = isWhite ? game.black : game.white;
              const color = isWhite ? "White" : "Black";
              const resultColor = game.result === "1-0" ? (isWhite ? "text-green-600" : "text-red-600") 
                : game.result === "0-1" ? (isWhite ? "text-red-600" : "text-green-600") 
                : "text-muted-foreground";

              return (
                <Link key={game.id} to={`/game/${game.id}`}>
                  <Card className="p-4 hover:border-accent transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`w-3 h-3 rounded-full ${isWhite ? 'bg-gray-100 border' : 'bg-gray-900'}`} title={`Played as ${color}`}></span>
                        <span className="font-semibold">vs {opponent?.name}</span>
                        <span className="text-xs text-muted-foreground">({opponent?.rating})</span>
                      </div>
                      <div className="text-sm text-muted-foreground flex items-center gap-2">
                        <span>{game.tournament?.name}</span>
                        <span>•</span>
                        <span>{game.date}</span>
                      </div>
                    </div>
                    <div className={`text-lg font-bold font-mono ${resultColor}`}>
                      {game.result}
                    </div>
                  </Card>
                </Link>
              );
            })}
          </TabsContent>

          <TabsContent value="tournaments">
            <div className="grid sm:grid-cols-2 gap-4">
              {uniqueTournaments.map((t: any) => (
                <Link key={t.id} to={`/tournament/${t.id}`}>
                  <Card className="p-6 hover:shadow-md transition-all">
                    <h3 className="font-bold text-lg mb-2">{t.name}</h3>
                    <div className="space-y-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        {t.location}
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        {format(new Date(t.start_date), "MMMM yyyy")}
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
              {uniqueTournaments.length === 0 && (
                <div className="col-span-full py-12 text-center text-muted-foreground">
                  No tournament history found.
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default PlayerProfile;