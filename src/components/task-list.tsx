"use client";

import { useState, useEffect, FormEvent, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Plus, Trash2, CalendarIcon, Sparkles, GitMerge, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { suggestTasks } from "@/ai/flows/suggest-tasks-flow";
import { breakdownTask } from "@/ai/flows/breakdown-task-flow";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

type Priority = "Low" | "Medium" | "High" | "None";

interface Task {
  id: number;
  text: string;
  completed: boolean;
  priority: Priority;
  dueDate?: Date;
  category?: string;
}

const LOCAL_STORAGE_KEY = "taskmaster.tasks";

const priorityColors: Record<Priority, string> = {
  "High": "bg-red-500",
  "Medium": "bg-yellow-500",
  "Low": "bg-green-500",
  "None": "bg-gray-400",
};

export function TaskList() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [isClient, setIsClient] = useState(false);
  const [sort, setSort] = useState<"priority" | "dueDate" | "default">("default");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const [aiGoal, setAiGoal] = useState("");
  const [suggestedTasks, setSuggestedTasks] = useState<string[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);

  const [breakingDownTask, setBreakingDownTask] = useState<Task | null>(null);
  const [subtaskSuggestions, setSubtaskSuggestions] = useState<string[]>([]);
  const [isBreakingDown, setIsBreakingDown] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isClient) {
      try {
        const storedTasks = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (storedTasks) {
          const parsedTasks = JSON.parse(storedTasks, (key, value) => {
            if (key === "dueDate" && value) {
              return new Date(value);
            }
            return value;
          });
          setTasks(parsedTasks);
        }
      } catch (error) {
        console.error("Failed to parse tasks from localStorage", error);
        localStorage.removeItem(LOCAL_STORAGE_KEY);
      }
    }
  }, [isClient]);

  useEffect(() => {
    if (isClient) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(tasks));
    }
  }, [tasks, isClient]);
  
  const handleSuggestTasks = async (e: FormEvent) => {
    e.preventDefault();
    if (!aiGoal.trim()) return;
    setIsSuggesting(true);
    setSuggestedTasks([]);
    try {
      const result = await suggestTasks({ goal: aiGoal });
      setSuggestedTasks(result.suggestions);
    } catch(e) {
      console.error(e);
    } finally {
      setIsSuggesting(false);
    }
  };

  const addTaskFromSuggestion = (text: string) => {
    const task: Task = {
      id: Date.now() + Math.random(),
      text: text,
      completed: false,
      priority: "None",
      category: breakingDownTask?.category,
    };
    setTasks([task, ...tasks]);
    setSuggestedTasks(suggestedTasks.filter((t) => t !== text));
    setSubtaskSuggestions(subtaskSuggestions.filter((t) => t !== text));
  }

  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    if (newTask.trim() === "") return;
    const task: Task = {
      id: Date.now(),
      text: newTask.trim(),
      completed: false,
      priority: "None",
      category: newCategory.trim() || undefined,
    };
    setTasks([task, ...tasks]);
    setNewTask("");
    setNewCategory("");
  };

  const handleToggleComplete = (id: number) => {
    setTasks(
      tasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  };

  const handleDeleteTask = (id: number) => {
    setTasks(tasks.filter((task) => task.id !== id));
  };
  
  const handleSetPriority = (id: number, priority: Priority) => {
    setTasks(
      tasks.map((task) => (task.id === id ? { ...task, priority } : task))
    );
  };

  const handleSetDueDate = (id: number, dueDate?: Date) => {
    setTasks(
      tasks.map((task) => (task.id === id ? { ...task, dueDate } : task))
    );
  };
  
  const handleBreakdownTask = async (task: Task) => {
    setBreakingDownTask(task);
    setIsBreakingDown(true);
    setSubtaskSuggestions([]);
    try {
      const result = await breakdownTask({ task: task.text });
      setSubtaskSuggestions(result.subtasks);
    } catch (e) {
      console.error(e);
    } finally {
      setIsBreakingDown(false);
    }
  };

  const categories = useMemo(() => {
    const allCategories = tasks.reduce((acc, task) => {
      if (task.category) {
        acc.add(task.category);
      }
      return acc;
    }, new Set<string>());
    return Array.from(allCategories);
  }, [tasks]);

  const sortedAndFilteredTasks = [...tasks]
    .filter(task => categoryFilter === 'all' || task.category === categoryFilter)
    .sort((a, b) => {
      if (sort === "priority") {
        const priorityOrder: Record<Priority, number> = { "High": 3, "Medium": 2, "Low": 1, "None": 0 };
        if (priorityOrder[b.priority] !== priorityOrder[a.priority]) {
          return priorityOrder[b.priority] - priorityOrder[a.priority];
        }
      }
      if (sort === 'dueDate') {
        if (a.dueDate && b.dueDate) {
          return a.dueDate.getTime() - b.dueDate.getTime();
        }
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
      }
      return b.id - a.id; // Fallback to creation order
    });

  return (
    <>
    <div className="w-full max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
      <Card className="w-full shadow-lg border-2 lg:col-span-2">
        <CardHeader>
          <CardTitle className="font-headline text-3xl text-center">
            TaskMaster
          </CardTitle>
          <CardDescription className="text-center">
            Your daily tasks, simplified and prioritized.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAddTask} className="flex gap-2 mb-4">
            <div className="flex-grow grid grid-cols-3 gap-2">
              <Input
                type="text"
                value={newTask}
                onChange={(e) => setNewTask(e.target.value)}
                placeholder="Add a new task..."
                aria-label="New task input"
                className="col-span-2"
              />
              <Input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Category (optional)"
                aria-label="Category input"
              />
            </div>
            <Button type="submit" size="icon" aria-label="Add new task">
              <Plus className="h-4 w-4" suppressHydrationWarning />
            </Button>
          </form>

          <div className="flex justify-between my-2">
            <Select onValueChange={setCategoryFilter} defaultValue="all">
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map(cat => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select onValueChange={(value) => setSort(value as any)} defaultValue="default">
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Default</SelectItem>
                <SelectItem value="priority">Priority</SelectItem>
                <SelectItem value="dueDate">Due Date</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <Separator />

          {sortedAndFilteredTasks.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {sortedAndFilteredTasks.map((task) => (
                <li
                  key={task.id}
                  className="flex items-start gap-3 p-2 rounded-md transition-colors hover:bg-accent group"
                >
                  <div className={cn("w-2 h-10 mt-1 rounded-full", priorityColors[task.priority])} />
                  <Checkbox
                    id={`task-${task.id}`}
                    checked={task.completed}
                    onCheckedChange={() => handleToggleComplete(task.id)}
                    className="mt-1"
                    aria-label={`Mark ${task.text} as ${
                      task.completed ? "incomplete" : "complete"
                    }`}
                  />
                  <div className="flex-1">
                    <label
                      htmlFor={`task-${task.id}`}
                      className={cn(
                        "cursor-pointer transition-all text-base",
                        task.completed && "text-muted-foreground line-through"
                      )}
                    >
                      {task.text}
                    </label>
                    <div className="flex items-center gap-2 mt-1">
                      {task.dueDate && (
                         <p className={cn("text-xs", new Date() > task.dueDate && !task.completed ? "text-destructive" : "text-muted-foreground")}>
                           Due: {format(task.dueDate, "PPP")}
                         </p>
                      )}
                      {task.category && <Badge variant="secondary">{task.category}</Badge>}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Select
                      value={task.priority}
                      onValueChange={(value: Priority) =>
                        handleSetPriority(task.id, value)
                      }
                    >
                      <SelectTrigger className="w-[100px] h-8 text-xs">
                        <SelectValue placeholder="Priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="None">None</SelectItem>
                        <SelectItem value="Low">Low</SelectItem>
                        <SelectItem value="Medium">Medium</SelectItem>
                        <SelectItem value="High">High</SelectItem>
                      </SelectContent>
                    </Select>

                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" size="icon" className="h-8 w-8">
                                <CalendarIcon className="h-4 w-4" suppressHydrationWarning />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                            <Calendar
                            mode="single"
                            selected={task.dueDate}
                            onSelect={(date) => handleSetDueDate(task.id, date ?? undefined)}
                            initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                    
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => handleBreakdownTask(task)}
                      className="h-8 w-8"
                      aria-label={`Break down task: ${task.text}`}
                    >
                      <GitMerge className="h-4 w-4" suppressHydrationWarning />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteTask(task.id)}
                      className="text-muted-foreground hover:text-destructive h-8 w-8"
                      aria-label={`Delete task: ${task.text}`}
                    >
                      <Trash2 className="h-4 w-4" suppressHydrationWarning />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-center text-muted-foreground py-10">
              <p className="font-semibold">No tasks here!</p>
              <p className="text-sm">Add a new task or adjust your filters.</p>
            </div>
          )}
        </CardContent>
      </Card>
      
      <Card className="w-full shadow-lg border-2">
        <CardHeader>
          <CardTitle className="font-headline text-2xl text-center flex items-center justify-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" suppressHydrationWarning /> AI Suggestions
          </CardTitle>
          <CardDescription className="text-center">
            Tell the AI your goal and get task ideas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSuggestTasks} className="flex gap-2 mb-4">
            <Input
              type="text"
              value={aiGoal}
              onChange={(e) => setAiGoal(e.target.value)}
              placeholder="e.g., plan a birthday party"
              aria-label="AI goal input"
              disabled={isSuggesting}
            />
            <Button type="submit" size="icon" aria-label="Get suggestions" disabled={isSuggesting}>
              <Sparkles className="h-4 w-4" suppressHydrationWarning />
            </Button>
          </form>
          <Separator />
          {isSuggesting && (
            <div className="text-center text-muted-foreground py-10">
              <p>Generating ideas...</p>
            </div>
          )}
          {suggestedTasks.length > 0 && (
            <ul className="mt-4 space-y-2">
              {suggestedTasks.map((text, index) => (
                <li key={index} className="flex items-center gap-2 p-2 rounded-md bg-accent/50 group">
                  <span className="flex-1">{text}</span>
                  <Button size="sm" onClick={() => addTaskFromSuggestion(text)} className="opacity-0 group-hover:opacity-100">Add</Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>

    <Dialog open={!!breakingDownTask} onOpenChange={(open) => !open && setBreakingDownTask(null)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Breakdown: {breakingDownTask?.text}</DialogTitle>
          <DialogDescription>
            Here are some subtasks suggested by AI to help you tackle this task. Add the ones you find helpful.
          </DialogDescription>
        </DialogHeader>
        {isBreakingDown && (
          <div className="text-center text-muted-foreground py-10">
            <p>Generating subtasks...</p>
          </div>
        )}
        {subtaskSuggestions.length > 0 && (
          <ul className="mt-4 space-y-2">
            {subtaskSuggestions.map((text, index) => (
              <li key={index} className="flex items-center gap-2 p-2 rounded-md bg-accent/50 group">
                <span className="flex-1">{text}</span>
                <Button size="sm" onClick={() => addTaskFromSuggestion(text)} className="opacity-0 group-hover:opacity-100">Add</Button>
              </li>
            ))}
          </ul>
        )}
        {subtaskSuggestions.length === 0 && !isBreakingDown && (
             <div className="text-center text-muted-foreground py-10">
                <p>No sub-tasks were generated.</p>
             </div>
        )}
      </DialogContent>
    </Dialog>
    </>
  );
}
