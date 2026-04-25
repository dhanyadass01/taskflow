import React from 'react';
import { Task, TaskStatus } from '@/types';
import { TaskCard } from './TaskCard';
import { DragDropContext, Droppable, DropResult } from '@hello-pangea/dnd';
import { useLocalApp } from '@/lib/localApp';
import { Button } from '@/components/ui/button';
import { Plus, MoreHorizontal } from 'lucide-react';
import { toast } from 'sonner';

interface KanbanBoardProps {
  tasks: Task[];
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onAddTask: (status: TaskStatus) => void;
}

export function KanbanBoard({ tasks, onEditTask, onDeleteTask, onAddTask }: KanbanBoardProps) {
  const { moveTask } = useLocalApp();
  const columns: TaskStatus[] = ['Pending', 'In Progress', 'Completed'];

  const onDragEnd = async (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const task = tasks.find(t => t.id === draggableId);
    if (!task) return;

    const newStatus = destination.droppableId as TaskStatus;
    
    try {
      await moveTask(draggableId, newStatus);
    } catch (error) {
      console.error('Move task error:', error);
      toast.error('Failed to move task');
    }
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full min-h-[calc(100vh-250px)]">
        {columns.map((status) => (
          <div key={status} className="flex flex-col h-full bg-muted/30 rounded-xl border border-border/50 overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b bg-background/50">
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-sm uppercase tracking-wider">{status}</h2>
                <span className="bg-muted px-2 py-0.5 rounded-full text-[10px] font-bold text-muted-foreground">
                  {tasks.filter(t => t.status === status).length}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onAddTask(status)}>
                  <Plus className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <Droppable droppableId={status}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`flex-1 p-3 transition-colors ${
                    snapshot.isDraggingOver ? 'bg-primary/5' : ''
                  } min-h-[150px] overflow-y-auto`}
                >
                  {tasks
                    .filter((task) => task.status === status)
                    .sort((a, b) => (a.order || 0) - (b.order || 0))
                    .map((task, index) => (
                      <TaskCard
                        key={task.id}
                        {...({
                          task,
                          index,
                          onEdit: onEditTask,
                          onDelete: onDeleteTask
                        } as any)}
                      />
                    ))}
                  {provided.placeholder}
                  
                  {tasks.filter(t => t.status === status).length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-muted-foreground/40 py-12 border-2 border-dashed border-muted rounded-lg">
                      <p className="text-xs font-medium">No tasks yet</p>
                    </div>
                  )}
                </div>
              )}
            </Droppable>
          </div>
        ))}
      </div>
    </DragDropContext>
  );
}
