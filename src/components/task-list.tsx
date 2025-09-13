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
import { Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Task {
  id: number;
  text: string;
  completed: boolean;
}

const LOCAL_STORAGE_KEY = "taskmaster.tasks";

export function TaskList() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState("");
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (isClient) {
      try {
        const storedTasks = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (storedTasks) {
          const parsedTasks = JSON.parse(storedTasks);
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

  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    if (newTask.trim() === "") return;
    const task: Task = {
      id: Date.now(),
      text: newTask.trim(),
      completed: false,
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
  
  const sortedTasks = [...tasks].sort((a, b) => b.id - a.id);

  return (
    <Card className="w-full max-w-2xl shadow-lg border-2">
      <CardHeader>
        <CardTitle className="font-headline text-3xl text-center">
          TaskMaster
        </CardTitle>
        <CardDescription className="text-center">
          A simple and elegant to-do list.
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
        
        <Separator />

        {sortedTasks.length > 0 ? (
          <ul className="mt-4 space-y-2">
            {sortedTasks.map((task) => (
              <li
                key={task.id}
                className="flex items-center gap-3 p-2 rounded-md transition-colors hover:bg-accent group"
              >
                <Checkbox
                  id={`task-${task.id}`}
                  checked={task.completed}
                  onCheckedChange={() => handleToggleComplete(task.id)}
                  aria-label={`Mark ${task.text} as ${
                    task.completed ? "incomplete" : "complete"
                  }`}
                />
                <div className="flex-1">
                  <label
                    htmlFor={`task-${task.id}`}
                    className={cn(
                      "cursor-pointer transition-all",
                      task.completed && "text-muted-foreground line-through"
                    )}
                  >
                    {task.text}
                  </label>
                </div>
                
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDeleteTask(task.id)}
                  className="text-muted-foreground hover:text-destructive h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                  aria-label={`Delete task: ${task.text}`}
                >
                  <Trash2 className="h-4 w-4" suppressHydrationWarning />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="text-center text-muted-foreground py-10">
            <p className="font-semibold">No tasks yet!</p>
            <p className="text-sm">Add a new task to get started.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
