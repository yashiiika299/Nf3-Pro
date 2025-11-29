import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Loader2, User, Save, ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

type PlayerForm = {
  name: string;
  rating: number;
  country: string;
};

const CreatePlayer = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<PlayerForm>();

  const onSubmit = async (data: PlayerForm) => {
    setIsLoading(true);
    try {
      // Check auth (optional - depends on your RLS policy)
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error("You must be logged in to add players.");

      const { data: player, error } = await supabase
        .from("players")
        .insert({
          name: data.name,
          rating: data.rating,
          country: data.country,
          // profile_id can be null if this is just a database record, 
          // or linked if you are creating a "User" profile. 
          // For now, we assume these are just chess players in the DB.
        })
        .select()
        .single();

      if (error) throw error;

      toast({ title: "Success!", description: "Player added to database." });
      navigate(`/player/${player.id}`);
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-xl mx-auto">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-6 pl-0">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>

        <h1 className="text-3xl font-bold mb-2">Add New Player</h1>
        <p className="text-muted-foreground mb-8">Create a player profile to track stats and games.</p>
        
        <Card className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input {...register("name", { required: true })} placeholder="e.g. Garry Kasparov" />
              {errors.name && <span className="text-destructive text-sm">Name is required</span>}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Rating (Elo)</Label>
                <Input type="number" {...register("rating", { required: true, min: 0 })} placeholder="1200" />
              </div>
              
              <div className="space-y-2">
                <Label>Country</Label>
                <Input {...register("country")} placeholder="e.g. Russia" />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? <Loader2 className="animate-spin mr-2" /> : <Save className="mr-2 h-4 w-4" />}
              Save Player
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

export default CreatePlayer;