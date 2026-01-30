import React from 'react';
import WorkspaceCard from './WorkspaceCard';

const WorkspaceGrid = () => {
  const workspaces = [
    {
      id: 'erika-secops',
      name: 'Erika SecOps',
      type: 'Personal',
      description: 'Your default workspace',
      avatar: 'E',
      avatarBg: 'bg-cyan-500',
      defaultTab: 'compliance'
    },
    {
      id: 'techcorp-security',
      name: 'TechCorp Security',
      type: 'Team',
      description: 'Shared team workspace',
      avatar: 'T',
      avatarBg: 'bg-yellow-500',
      defaultTab: 'activity'
    }
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {workspaces.map((workspace, index) => (
        <div 
          key={workspace.id}
          className="animate-fade-in-up"
          style={{ animationDelay: `${(index + 3) * 150}ms` }}
        >
          <WorkspaceCard workspace={workspace} />
        </div>
      ))}
    </div>
  );
};

export default WorkspaceGrid;
