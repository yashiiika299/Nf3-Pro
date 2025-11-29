import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Tournaments from "./pages/Tournaments";
import TournamentDetail from "./pages/TournamentDetail";
import GameViewer from "./pages/GameViewer";
import Upload from "./pages/Upload";
import PlayerProfile from "./pages/PlayerProfile";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import CreateTournament from "./pages/CreateTournament";
import Players from "./pages/Players"
import CreatePlayer from "./pages/CreatePlayer";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/players" element={<Players />} />
          <Route path="/players/new" element={<CreatePlayer />} />
          <Route path="/tournaments/new" element={<CreateTournament />} />
          <Route path="/" element={<Home />} />
          <Route path="/tournaments" element={<Tournaments />} />
          <Route path="/tournament/:id" element={<TournamentDetail />} />
          <Route path="/game/:id" element={<GameViewer />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/player/:id" element={<PlayerProfile />} />
          <Route path="/auth" element={<Auth />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
