"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { generatePoemFromImage } from "@/ai/flows/generate-poem-from-image";
import { curateImageRegionForPoem } from "@/ai/flows/curate-image-region-for-poem";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2, UploadCloud, Wand2 } from "lucide-react";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { Skeleton } from "@/components/ui/skeleton";

const poemFormSchema = z.object({
  poemStyle: z.string({
    required_error: "Please select a poem style.",
  }),
});

type PoemFormValues = z.infer<typeof poemFormSchema>;

type CropRegion = { x: number; y: number; width: number; height: number };

const poemStyles = ["Haiku", "Sonnet", "Free Verse", "Limerick", "Ode"];
const defaultImage = PlaceHolderImages.find(img => img.id === 'poem-vision-hero');

export default function PoemGenerator() {
  const { toast } = useToast();
  const [imageDataUri, setImageDataUri] = useState<string | null>(defaultImage?.imageUrl || null);
  const [displayImageUrl, setDisplayImageUrl] = useState<string | null>(defaultImage?.imageUrl || null);
  const [generatedPoem, setGeneratedPoem] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCropping, setIsCropping] = useState(false);
  const [cropRegion, setCropRegion] = useState<CropRegion | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<PoemFormValues>({
    resolver: zodResolver(poemFormSchema),
    defaultValues: {
      poemStyle: "Free Verse",
    },
  });

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setImageDataUri(e.target?.result as string);
        setDisplayImageUrl(URL.createObjectURL(file));
        setGeneratedPoem(null);
        setCropRegion(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: PoemFormValues) => {
    if (!imageDataUri) {
      toast({
        variant: "destructive",
        title: "No Image",
        description: "Please upload an image to generate a poem.",
      });
      return;
    }
    
    setIsLoading(true);
    setGeneratedPoem(null);

    try {
      let finalImageDataUri = imageDataUri;

      if (isCropping && cropRegion) {
        const curatedResult = await curateImageRegionForPoem({
          photoDataUri: imageDataUri,
          ...cropRegion,
        });
        finalImageDataUri = curatedResult.curatedPhotoDataUri;
      }
      
      const result = await generatePoemFromImage({
        photoDataUri: finalImageDataUri,
        poemStyle: data.poemStyle,
      });

      setGeneratedPoem(result.poem);
    } catch (error) {
      console.error(error);
      toast({
        variant: "destructive",
        title: "Generation Failed",
        description:
          "There was an error generating your poem. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="space-y-8">
      <header className="text-center">
        <h1 className="font-headline text-5xl font-bold tracking-tight text-primary">
          PoemVision
        </h1>
        <p className="mt-2 text-lg text-foreground/80">
          Transform your photos into poetry.
        </p>
      </header>
      
      <Card className="overflow-hidden shadow-lg">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle className="font-headline text-2xl">Create Your Poem</CardTitle>
              <CardDescription>
                Upload an image and choose a style to begin.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Image</Label>
                {displayImageUrl ? (
                    <div className="relative w-full aspect-video rounded-lg overflow-hidden border-2 border-dashed border-border flex items-center justify-center bg-muted/50">
                        <ImageSelector
                            src={displayImageUrl}
                            enabled={isCropping}
                            onCrop={setCropRegion}
                        />
                    </div>
                ) : (
                    <div
                        className="relative w-full aspect-video rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center text-muted-foreground hover:border-primary hover:text-primary transition-colors cursor-pointer bg-muted/50"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <UploadCloud className="w-12 h-12" />
                        <span className="mt-2 font-medium">Click to upload an image</span>
                    </div>
                )}
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    accept="image/*"
                    className="hidden"
                />
                {displayImageUrl && (
                  <div className="flex justify-between items-center pt-2">
                    <div className="flex items-center space-x-2">
                      <Switch
                        id="crop-mode"
                        checked={isCropping}
                        onCheckedChange={setIsCropping}
                      />
                      <Label htmlFor="crop-mode">Crop Image</Label>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                      Change Image
                    </Button>
                  </div>
                )}
              </div>

              <FormField
                control={form.control}
                name="poemStyle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Poem Style</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a poem style" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {poemStyles.map((style) => (
                          <SelectItem key={style} value={style}>
                            {style}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter>
              <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={isLoading}>
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Wand2 className="mr-2 h-4 w-4" />
                )}
                Generate Poem
              </Button>
            </CardFooter>
          </form>
        </Form>
      </Card>
      
      <AnimatePresence>
        {isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="shadow-lg">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl">Crafting your verse...</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Skeleton className="h-4 w-5/6" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/6" />
                  <Skeleton className="h-4 w-5/6" />
                </CardContent>
              </Card>
            </motion.div>
        )}
        {generatedPoem && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="font-headline text-2xl">Your Poem</CardTitle>
                <CardDescription>Inspired by your image in the style of {form.getValues("poemStyle")}.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap leading-relaxed font-body text-base">
                  {generatedPoem}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Image Selector with Cropping Component
interface ImageSelectorProps {
  src: string;
  enabled: boolean;
  onCrop: (region: CropRegion | null) => void;
}

const ImageSelector: React.FC<ImageSelectorProps> = ({ src, enabled, onCrop }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [selection, setSelection] = useState<CropRegion | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPoint, setStartPoint] = useState<{ x: number, y: number } | null>(null);

  useEffect(() => {
    if (!enabled) {
      setSelection(null);
      onCrop(null);
    }
  }, [enabled, onCrop]);
  
  const getRelativeCoords = (e: React.MouseEvent<HTMLDivElement>) => {
    if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        return { x, y };
    }
    return { x: 0, y: 0 };
  }

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enabled) return;
    setIsDrawing(true);
    setStartPoint(getRelativeCoords(e));
    setSelection(null);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDrawing || !startPoint) return;
    const currentPoint = getRelativeCoords(e);
    const x = Math.min(startPoint.x, currentPoint.x);
    const y = Math.min(startPoint.y, currentPoint.y);
    const width = Math.abs(startPoint.x - currentPoint.x);
    const height = Math.abs(startPoint.y - currentPoint.y);
    setSelection({ x, y, width, height });
  };

  const handleMouseUp = () => {
    if (!isDrawing || !selection || !imageRef.current) return;
    setIsDrawing(false);

    const { naturalWidth, naturalHeight } = imageRef.current;
    const { offsetWidth, offsetHeight } = imageRef.current;
    
    const scaleX = naturalWidth / offsetWidth;
    const scaleY = naturalHeight / offsetHeight;

    const finalCrop = {
        x: selection.x * scaleX,
        y: selection.y * scaleY,
        width: selection.width * scaleX,
        height: selection.height * scaleY,
    };
    onCrop(finalCrop);
  };
  
  return (
    <div
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      className={`relative w-full h-full select-none ${enabled ? 'cursor-crosshair' : ''}`}
    >
      <Image
        ref={imageRef}
        src={src}
        alt="Image for poem generation"
        fill
        style={{ objectFit: "contain" }}
        className="pointer-events-none"
        priority
        data-ai-hint={defaultImage?.imageHint}
      />
      {enabled && selection && (
        <div
          className="absolute border-2 border-accent bg-accent/20 pointer-events-none"
          style={{
            left: `${selection.x}px`,
            top: `${selection.y}px`,
            width: `${selection.width}px`,
            height: `${selection.height}px`,
          }}
        />
      )}
    </div>
  );
};