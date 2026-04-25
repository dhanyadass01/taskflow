import React from 'react';
import { Task } from '@/types';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, Edit2, Trash2, GripVertical } from 'lucide-react';
import { format } from 'date-fns';
import { Draggable } from '@hello-pangea/dnd';
import { cn } from '@/lib/utils';

interface TaskCardProps {
  task: Task;
  index: number;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

export function TaskCard({ task, index, onEdit, onDelete }: TaskCardProps) {
  const statusColors = {
    'Pending': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-200 dark:border-yellow-800',
    'In Progress': 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800',
    'Completed': 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800',
  };

  const dueDateObj = task.dueDate && typeof task.dueDate.toDate === 'function' ? task.dueDate.toDate() : null;
  const completedAtObj = task.completedAt && typeof task.completedAt.toDate === 'function' ? task.completedAt.toDate() : null;

  const isOverdue = dueDateObj && new Date(dueDateObj) < new Date() && task.status !== 'Completed';
  
  const isCompletedOnTime = task.status === 'Completed' && 
                            (!dueDateObj || (completedAtObj && completedAtObj <= dueDateObj));
  
  const isCompletedLate = task.status === 'Completed' && 
                          dueDateObj && completedAtObj && completedAtObj > dueDateObj;

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={cn(
            "mb-3 transition-all",
            snapshot.isDragging ? "scale-105 rotate-2 z-50" : ""
          )}
        >
          <Card className={cn(
            "group border-l-4 shadow-sm hover:shadow-md transition-shadow",
            task.status === 'Pending' ? "border-l-yellow-500" : 
            task.status === 'In Progress' ? "border-l-blue-500 shadow-blue-500/10" : 
            "border-l-green-500"
          )}>
            <CardHeader className="p-4 pb-2 flex flex-row items-start justify-between space-y-0">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing p-1 hover:bg-muted rounded transition-colors">
                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                </div>
                <h3 className={cn(
                  "font-semibold text-sm truncate leading-tight",
                  task.status === 'Completed' && "text-muted-foreground line-through"
                )}>{task.title}</h3>
              </div>
              <Badge variant="outline" className={cn("ml-2 whitespace-nowrap text-[10px] px-1.5 py-0", statusColors[task.status])}>
                {task.status === 'Completed' && isCompletedOnTime && '✓ On Time'}
                {task.status === 'Completed' && isCompletedLate && '⚠ Completed Late'}
                {task.status !== 'Completed' && task.status}
              </Badge>
            </CardHeader>
            <CardContent className="p-4 pt-0 pb-2">
              <p className={cn(
                "text-xs text-muted-foreground line-clamp-2 min-h-[2.5rem]",
                task.status === 'Completed' && "opacity-60"
              )}>
                {task.description || "No description provided."}
              </p>
            </CardContent>
            <CardFooter className="p-4 pt-0 flex items-center justify-between">
              <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                {dueDateObj && (
                  <div className={cn(
                    "flex items-center gap-1", 
                    isOverdue ? "text-destructive font-medium" : "",
                    isCompletedOnTime ? "text-green-600 dark:text-green-400" : ""
                  )}>
                    <Calendar className="h-3 w-3" />
                    <span>{format(dueDateObj, 'MMM d')}</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>{task.createdAt && typeof task.createdAt.toDate === 'function' ? format(task.createdAt.toDate(), 'HH:mm') : '--:--'}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(task)}>
                  <Edit2 className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => onDelete(task.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardFooter>
          </Card>
        </div>
      )}
    </Draggable>
  );
}
