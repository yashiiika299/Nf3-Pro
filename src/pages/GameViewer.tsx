import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Chessboard } from "react-chessboard";
import { Chess } from "chess.js";
import { ArrowLeft, ChevronLeft, ChevronRight, SkipBack, SkipForward, Download, Loader2 } from "lucide-react";
import { format } from "date-fns";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const GameViewer = () => {
  const { id } = useParams();
  const [game] = useState(new Chess());
  const [currentMove, setCurrentMove] = useState(0);
  // We keep a history of FEN strings to render the board at each step
  const [history, setHistory] = useState<string[]>([]);

  // Fetch Game Data
  const { data: gameData, isLoading, error } = useQuery({
    queryKey: ["game", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("games")
        .select(`
          *,
          white:players!games_white_player_id_fkey(name, rating),
          black:players!games_black_player_id_fkey(name, rating),
          tournament:tournaments(name)
        `)
        .eq("id", Number(id))
        .single();

      if (error) throw error;
      return data;
    },
  });

  // Load PGN when data arrives
  useEffect(() => {
    if (gameData?.pgn) {
      try {
        game.loadPgn(gameData.pgn);
        // Get all historical positions (FENs) from the PGN
        const historyObjects = game.history({ verbose: true });
        
        // We need to rebuild the FEN history manually to step through it visually
        const tempGame = new Chess();
        const fens = [tempGame.fen()]; // Start position
        
        historyObjects.forEach(move => {
          tempGame.move(move);
          fens.push(tempGame.fen());
        });
        
        setHistory(fens);
        // Reset main game instance to start or end based on preference
        // Here we reset visual board to start
        game.reset();
        setCurrentMove(0);
      } catch (e) {
        console.error("Invalid PGN:", e);
      }
    }
  }, [gameData, game]);

  // Navigation Handlers
  const handleFirst = () => setCurrentMove(0);
  
  const handlePrevious = () => {
    if (currentMove > 0) setCurrentMove(currentMove - 1);
  };

  const handleNext = () => {
    if (currentMove < history.length - 1) setCurrentMove(currentMove + 1);
  };

  const handleLast = () => setCurrentMove(history.length - 1);

  // Keyboard navigation support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") handlePrevious();
      if (e.key === "ArrowRight") handleNext();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentMove, history.length]);

  const downloadPGN = () => {
    if (!gameData?.pgn) return;
    const blob = new Blob([gameData.pgn], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `game-${id}.pgn`;
    a.click();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (error || !gameData) {
    return (
      <div className="min-h-screen flex items-center justify-center text-destructive">
        Game not found or error loading game.
      </div>
    );
  }

  // Extract moves for the list view
  // We use a temp chess instance to get clean move notation
  const moveListGame = new Chess();
  if (gameData.pgn) moveListGame.loadPgn(gameData.pgn);
  const moves = moveListGame.history();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <Link to={`/tournament/${gameData.tournament_id}`}>
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Tournament
          </Button>
        </Link>

        <div className="grid lg:grid-cols-[1fr_400px] gap-8">
          {/* Chessboard Area */}
          <div>
            <Card className="p-6">
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-2">
                  {gameData.white?.name} <span className="text-muted-foreground text-lg">({gameData.white?.rating})</span>
                  <span className="mx-2">vs</span>
                  {gameData.black?.name} <span className="text-muted-foreground text-lg">({gameData.black?.rating})</span>
                </h2>
                <div className="flex gap-4 text-sm text-muted-foreground">
                  <span className="font-semibold text-accent">{gameData.tournament?.name}</span>
                  <span>•</span>
                  <span>Round {gameData.round_number}</span>
                  <span>•</span>
                  <span>{gameData.date ? format(new Date(gameData.date), "MMMM d, yyyy") : "Date N/A"}</span>
                </div>
              </div>

              <div className="max-w-[600px] mx-auto select-none">
                {/* @ts-ignore: react-chessboard types might be missing position prop definition */}
                <Chessboard 
                  position={history[currentMove] || "start"} 
                  arePiecesDraggable={false}
                  animationDuration={200}
                />
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-2 mt-6">
                <Button variant="outline" size="icon" onClick={handleFirst} disabled={currentMove === 0}>
                  <SkipBack className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" onClick={handlePrevious} disabled={currentMove === 0}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                
                <span className="px-4 text-sm font-medium tabular-nums min-w-[100px] text-center">
                  Move {Math.ceil(currentMove / 2)} / {Math.ceil((history.length - 1) / 2)}
                </span>
                
                <Button variant="outline" size="icon" onClick={handleNext} disabled={currentMove === history.length - 1}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" onClick={handleLast} disabled={currentMove === history.length - 1}>
                  <SkipForward className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Game Info */}
            <Card className="p-6">
              <h3 className="font-semibold mb-4">Game Information</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">White</span>
                  <span className="font-medium">{gameData.white?.name}</span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Black</span>
                  <span className="font-medium">{gameData.black?.name}</span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-muted-foreground">Result</span>
                  <span className="font-mono font-bold text-lg">{gameData.result}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">ECO Code</span>
                  <span>{/* We could store ECO in DB later */} - </span>
                </div>
              </div>
              <Button className="w-full mt-6" variant="outline" onClick={downloadPGN}>
                <Download className="mr-2 h-4 w-4" />
                Download PGN
              </Button>
            </Card>

            {/* Move List */}
            <Card className="p-6 h-[400px] flex flex-col">
              <h3 className="font-semibold mb-4">Moves</h3>
              <div className="overflow-y-auto flex-1 pr-2">
                <div className="grid grid-cols-[3rem_1fr_1fr] gap-y-1 text-sm">
                  {/* Header */}
                  <div className="font-medium text-muted-foreground pb-2">#</div>
                  <div className="font-medium text-muted-foreground pb-2">White</div>
                  <div className="font-medium text-muted-foreground pb-2">Black</div>

                  {/* Moves */}
                  {Array.from({ length: Math.ceil(moves.length / 2) }).map((_, i) => {
                    const moveNum = i + 1;
                    const whiteIndex = i * 2;
                    const blackIndex = i * 2 + 1;
                    
                    // Indices in 'history' array (0 is start position)
                    const whiteHistoryIndex = whiteIndex + 1;
                    const blackHistoryIndex = blackIndex + 1;

                    return (
                      <div key={i} className="contents group">
                        <div className="py-1 text-muted-foreground">{moveNum}.</div>
                        
                        {/* White Move */}
                        <div 
                          className={`py-1 px-2 rounded cursor-pointer transition-colors ${
                            currentMove === whiteHistoryIndex ? 'bg-accent text-accent-foreground font-medium' : 'hover:bg-muted'
                          }`}
                          onClick={() => setCurrentMove(whiteHistoryIndex)}
                        >
                          {moves[whiteIndex]}
                        </div>

                        {/* Black Move */}
                        {moves[blackIndex] ? (
                          <div 
                            className={`py-1 px-2 rounded cursor-pointer transition-colors ${
                              currentMove === blackHistoryIndex ? 'bg-accent text-accent-foreground font-medium' : 'hover:bg-muted'
                            }`}
                            onClick={() => setCurrentMove(blackHistoryIndex)}
                          >
                            {moves[blackIndex]}
                          </div>
                        ) : (
                          <div></div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GameViewer;