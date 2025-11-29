import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, Trophy, Users, Upload, Calendar, MapPin, Loader2, User } from "lucide-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { ScrollArea } from "@/components/ui/scroll-area";

const Home = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Debounce search input to avoid too many DB calls
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // 1. Fetch Global Stats
  const { data: stats } = useQuery({
    queryKey: ["home-stats"],
    queryFn: async () => {
      const [games, tournaments, players] = await Promise.all([
        supabase.from("games").select("id", { count: "exact", head: true }),
        supabase.from("tournaments").select("id", { count: "exact", head: true }),
        supabase.from("players").select("id", { count: "exact", head: true }),
      ]);
      
      return {
        games: games.count || 0,
        tournaments: tournaments.count || 0,
        players: players.count || 0
      };
    },
  });

  // 2. Fetch Featured Tournaments (Latest 3)
  const { data: featuredTournaments, isLoading: isLoadingFeatured } = useQuery({
    queryKey: ["featured-tournaments"],
    queryFn: async () => {
      const { data } = await supabase
        .from("tournaments")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(3);
      return data || [];
    },
  });

  // 3. Global Search Query
  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ["global-search", debouncedSearch],
    queryFn: async () => {
      if (!debouncedSearch || debouncedSearch.length < 2) return null;

      const [players, tournaments] = await Promise.all([
        supabase.from("players").select("id, name, rating").ilike("name", `%${debouncedSearch}%`).limit(5),
        supabase.from("tournaments").select("id, name, location, date:start_date").ilike("name", `%${debouncedSearch}%`).limit(5)
      ]);

      return { players: players.data || [], tournaments: tournaments.data || [] };
    },
    enabled: debouncedSearch.length >= 2,
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative py-12 sm:py-20 px-4 bg-gradient-to-b from-primary to-primary/90 text-primary-foreground">
        <div className="max-w-4xl mx-auto text-center">
          <div className="flex flex-col items-center justify-center gap-4 mb-8">
            <div className="h-24 w-24 bg-white/10 rounded-full flex items-center justify-center backdrop-blur-sm border border-white/20">
              <img src="/nf3-pro.png" alt="Logo" className="h-16 w-16 object-contain opacity-90" />
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
              Chess Tournament Archive
            </h1>
            <p className="text-lg text-primary-foreground/80 max-w-2xl">
              Digitize scoresheets, analyze games, and track tournament history in one place.
            </p>
          </div>
          
          {/* Search Bar Container */}
          <div className="max-w-2xl mx-auto relative z-10 text-left">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground h-5 w-5" />
              <Input
                type="text"
                placeholder="Search players or tournaments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 h-14 text-lg bg-background text-foreground shadow-xl border-0 focus-visible:ring-2 ring-accent"
              />
              {isSearching && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              )}
            </div>

            {/* Search Results Dropdown */}
            {searchResults && (searchResults.players.length > 0 || searchResults.tournaments.length > 0) && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-popover text-popover-foreground rounded-lg shadow-2xl border overflow-hidden animate-in fade-in zoom-in-95">
                <ScrollArea className="max-h-[300px]">
                  <div className="p-2">
                    {/* Players Section */}
                    {searchResults.players.length > 0 && (
                      <div className="mb-2">
                        <div className="text-xs font-semibold text-muted-foreground px-3 py-2 uppercase tracking-wider">Players</div>
                        {searchResults.players.map(player => (
                          <div 
                            key={player.id}
                            onClick={() => navigate(`/player/${player.id}`)}
                            className="flex items-center gap-3 p-3 hover:bg-accent hover:text-accent-foreground rounded-md cursor-pointer transition-colors"
                          >
                            <User className="h-4 w-4 opacity-50" />
                            <div className="flex-1">
                              <div className="font-medium">{player.name}</div>
                              <div className="text-xs text-muted-foreground">Rating: {player.rating || "Unrated"}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Tournaments Section */}
                    {searchResults.tournaments.length > 0 && (
                      <div>
                        <div className="text-xs font-semibold text-muted-foreground px-3 py-2 uppercase tracking-wider">Tournaments</div>
                        {searchResults.tournaments.map(tournament => (
                          <div 
                            key={tournament.id}
                            onClick={() => navigate(`/tournament/${tournament.id}`)}
                            className="flex items-center gap-3 p-3 hover:bg-accent hover:text-accent-foreground rounded-md cursor-pointer transition-colors"
                          >
                            <Trophy className="h-4 w-4 opacity-50" />
                            <div className="flex-1">
                              <div className="font-medium">{tournament.name}</div>
                              <div className="text-xs text-muted-foreground">{tournament.location} • {tournament.date}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap justify-center gap-4 mt-8">
            <Link to="/tournaments">
              <Button size="lg" variant="secondary" className="font-semibold shadow-lg">
                <Trophy className="mr-2 h-5 w-5" />
                Browse Tournaments
              </Button>
            </Link>
            
            {/* NEW BUTTON */}
            <Link to="/players">
              <Button size="lg" variant="secondary" className="font-semibold shadow-lg">
                <Users className="mr-2 h-5 w-5" />
                Players
              </Button>
            </Link>

            <Link to="/upload">
              <Button size="lg" className="bg-accent hover:bg-accent/90 text-white font-semibold shadow-lg border-0">
                <Upload className="mr-2 h-5 w-5" />
                Upload Scoresheet
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Tournaments */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-3xl font-bold">Featured Tournaments</h2>
            <Link to="/tournaments" className="text-primary hover:underline text-sm font-medium">View All &rarr;</Link>
          </div>
          
          {isLoadingFeatured ? (
            <div className="grid sm:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => <div key={i} className="h-48 bg-muted animate-pulse rounded-xl" />)}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {featuredTournaments?.map((tournament) => (
                <Link key={tournament.id} to={`/tournament/${tournament.id}`}>
                  <Card className="h-full hover:shadow-xl transition-all duration-300 group border-muted hover:border-accent/50 cursor-pointer overflow-hidden">
                    <div className="p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="p-3 bg-accent/10 rounded-xl group-hover:bg-accent group-hover:text-white transition-colors">
                          <Trophy className="h-6 w-6 text-accent group-hover:text-white" />
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          tournament.status === 'Completed' ? 'bg-muted text-muted-foreground' : 'bg-green-100 text-green-700'
                        }`}>
                          {tournament.status}
                        </span>
                      </div>
                      
                      <h3 className="text-xl font-bold mb-2 group-hover:text-accent transition-colors line-clamp-1">{tournament.name}</h3>
                      
                      <div className="space-y-2 text-sm text-muted-foreground mt-4">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          <span className="truncate">{tournament.location}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>{format(new Date(tournament.start_date), "MMMM d, yyyy")}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4" />
                          <span>{tournament.rounds} Rounds</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Live Stats */}
      <section className="py-16 px-4 bg-muted/30 border-y">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
            <div className="p-6 bg-background rounded-2xl shadow-sm border">
              <div className="text-4xl font-extrabold text-accent mb-2">{stats?.games || 0}</div>
              <div className="text-muted-foreground font-medium uppercase tracking-wide text-sm">Games Archived</div>
            </div>
            <div className="p-6 bg-background rounded-2xl shadow-sm border">
              <div className="text-4xl font-extrabold text-accent mb-2">{stats?.tournaments || 0}</div>
              <div className="text-muted-foreground font-medium uppercase tracking-wide text-sm">Tournaments</div>
            </div>
            <div className="p-6 bg-background rounded-2xl shadow-sm border">
              <div className="text-4xl font-extrabold text-accent mb-2">{stats?.players || 0}</div>
              <div className="text-muted-foreground font-medium uppercase tracking-wide text-sm">Players Tracked</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;