import { useMemo } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Database, Globe, Monitor, Router, Server, Shield, Wifi } from 'lucide-react'
import { NETWORK_EDGES, type Host, visibleHosts } from '../sim/network'

const TYPE_ICON: Record<string, typeof Server> = {
  router: Router,
  firewall: Shield,
  server: Server,
  workstation: Monitor,
  database: Database,
  external: Globe,
  sensor: Wifi,
}

function HostNode({ data, selected }: NodeProps) {
  const host = (data as { host: Host }).host
  const Icon = TYPE_ICON[host.type] ?? Server
  const external = host.type === 'external'
  return (
    <div
      className={`flow-node-shell w-[150px] border bg-[#071015]/95 px-2.5 py-2 transition-colors ${
        selected
          ? 'border-accent shadow-[0_0_18px_rgb(var(--accent)/0.35)]'
          : external
            ? 'border-rose-500/50'
            : 'border-accent/25 hover:border-accent/60'
      }`}
    >
      <Handle type="target" position={Position.Left} />
      <div className="flex items-center gap-1.5">
        <Icon className={`h-3.5 w-3.5 ${external ? 'text-rose-400' : 'text-accent'}`} />
        <span className="truncate text-[11px] font-semibold text-white/90">{host.id}</span>
      </div>
      <div className="mt-1 truncate text-[9px] uppercase tracking-wider text-white/40">{host.role || host.type}</div>
      <div className="mt-0.5 font-mono text-[9px] text-cyber-cyan/80">{host.ip}</div>
      <div className="mt-1 flex items-center gap-1 text-[8px] uppercase tracking-wider text-white/30">
        <span className="h-1 w-1 animate-pulse rounded-full bg-accent" />
        {host.services.filter((s) => s.state === 'open').length} open
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  )
}

const nodeTypes: NodeTypes = { host: HostNode }

export function NetworkGraph({
  facts,
  selectedId,
  onSelect,
}: {
  facts: readonly string[]
  selectedId?: string | null
  onSelect: (host: Host) => void
}) {
  const events = useMemo(() => {
    const nodes: Node[] = visibleHosts(facts).map((host) => ({
      id: host.id,
      type: 'host',
      position: host.pos,
      data: { host },
      selected: selectedId === host.id,
    }))
    const edges: Edge[] = NETWORK_EDGES.filter((edge) => {
      const from = nodes.find((node) => node.id === edge.from)
      const to = nodes.find((node) => node.id === edge.to)
      return Boolean(from && to)
    }).map((edge) => ({
      id: edge.id,
      source: edge.from,
      target: edge.to,
      label: edge.label,
      animated: true,
      style: { stroke: 'rgb(34 211 238 / 0.45)', strokeWidth: 1.2 },
      labelStyle: { fill: '#7dd3fc', fontSize: 8, letterSpacing: 1 },
      labelBgStyle: { fill: '#050809', fillOpacity: 0.8 },
      markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12, color: 'rgb(34 211 238 / 0.6)' },
    }))
    return { nodes, edges }
  }, [facts, selectedId])

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={events.nodes}
        edges={events.edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.18 }}
        minZoom={0.35}
        maxZoom={1.6}
        proOptions={{ hideAttribution: true }}
        onNodeClick={(_, node) => onSelect((node.data as { host: Host }).host)}
        className="bg-transparent"
        nodesDraggable
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="rgba(255,255,255,0.09)" />
        <Controls
          showInteractive={false}
          className="!border !border-white/10 !bg-[#060b0f] [&_button]:!border-white/10 [&_button]:!bg-transparent [&_button]:!text-white/60 [&_button:hover]:!text-accent"
        />
      </ReactFlow>
    </div>
  )
}

