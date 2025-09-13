"use client";

import { useState, useEffect, FormEvent } from "react";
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
import { Plus, Trash2, CalendarIcon, Sparkles } from "lucide-react";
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

type Priority = "Low" | "Medium" | "High" | "None";

interface Task {
  id: number;
  text: string;
  completed: boolean;
  priority: Priority;
  dueDate?: Date;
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
  const [isClient, setIsClient] = useState(false);
  const [sort, setSort] = useState<"priority" | "dueDate" | "default">("default");
  
  const [aiGoal, setAiGoal] = useState("");
  const [suggestedTasks, setSuggestedTasks] = useState<string[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);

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
    };
    setTasks([task, ...tasks]);
    setSuggestedTasks(suggestedTasks.filter((t) => t !== text));
  }

  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    if (newTask.trim() === "") return;
    const task: Task = {
      id: Date.now(),
      text: newTask.trim(),
      completed: false,
      priority: "None",
    };
    setTasks([task, ...tasks]);
    setNewTask("");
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

  const sortedTasks = [...tasks].sort((a, b) => {
    if(sort === "priority") {
      const priorityOrder: Record<Priority, number> = { "High": 3, "Medium": 2, "Low": 1, "None": 0 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    }
    if (sort === 'dueDate') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.getTime() - b.dueDate.getTime();
      }
    return 0; // default order
  });

  return (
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
            <Input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="Add a new task..."
              aria-label="New task input"
            />
            <Button type="submit" size="icon" aria-label="Add new task">
              <Plus className="h-4 w-4" suppressHydrationWarning />
            </Button>
          </form>

          <div className="flex justify-end my-2">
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

          {sortedTasks.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {sortedTasks.map((task) => (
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
                    {task.dueDate && (
                       <p className={cn("text-sm", new Date() > task.dueDate && !task.completed ? "text-destructive" : "text-muted-foreground")}>
                         Due: {format(task.dueDate, "PPP")}
                       </p>
                    )}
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
                                <CalendarIcon className="h-4 w-4" />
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
              <p className="font-semibold">All tasks completed!</p>
              <p className="text-sm">Add a new task to get started.</p>
            </div>
          )}
        </CardContent>
      </Card>
      
      <Card className="w-full shadow-lg border-2">
        <CardHeader>
          <CardTitle className="font-headline text-2xl text-center flex items-center justify-center gap-2">
            <Sparkles className="h-6 w-6 text-primary" /> AI Suggestions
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
              <Sparkles className="h-4 w-4" />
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
  );
}
