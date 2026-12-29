import React, { useState, useEffect, useCallback, useMemo } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  MiniMap,
  useNodesState,
  useEdgesState,
  MarkerType,
  BackgroundVariant,
} from 'reactflow';
import 'reactflow/dist/style.css';

import {
  Network,
  Search,
  Filter,
  ShieldAlert,
  ArrowRight,
  RefreshCw,
  Info,
  Maximize2,
  TrendingDown,
  TrendingUp,
  CreditCard,
  Zap,
} from 'lucide-react';
import { EntityNode, EntityNodeData } from '../components/network/EntityNode';
import { RiskBadge } from '../components/common/RiskBadge';
import { NetworkGraphData, GraphNode } from '../types';
import { api } from '../services/api';

const nodeTypes = {
  entityNode: EntityNode,
};

export const NetworkGraphPage: React.FC = () => {
  const [graphRaw, setGraphRaw] = useState<NetworkGraphData | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesStateChange] = useEdgesState([]);
  const [selectedEntity, setSelectedEntity] = useState<any | null>(null);
  const [selectedEntityResolution, setSelectedEntityResolution] = useState<any | null>(null);

  // Path Finder State
  const [sourceNode, setSourceNode] = useState<string>('V001');
  const [targetNode, setTargetNode] = useState<string>('A003');
  const [pathResult, setPathResult] = useState<any | null>(null);
  const [isFindingPath, setIsFindingPath] = useState<boolean>(false);

  // Filter state
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  // Layout positions mapping
  const calculateLayout = useCallback((rawNodes: GraphNode[], rawEdges: any[], activePath: string[] = []) => {
    // Spatial layout clusters:
    // Left: Victim cluster
    // Center: Intermediary mule cluster & Hardware
    // Right: Cash-out endpoint cluster
    const positions: Record<string, { x: number; y: number }> = {
      'V001': { x: 50, y: 180 },
      '9876543210': { x: 50, y: 360 },
      'victim@upi': { x: 260, y: 100 },
      'A001': { x: 340, y: 220 },
      '9876500000': { x: 420, y: 400 },
      'IMEI001': { x: 240, y: 520 },
      'MAC001': { x: 440, y: 540 },
      'IMSI001': { x: 100, y: 520 },
      'IMSI003': { x: 580, y: 520 },
      'mule@upi': { x: 540, y: 120 },
      'A002': { x: 620, y: 240 },
      'cashout@upi': { x: 800, y: 140 },
      'A003': { x: 920, y: 260 },
      '9000000002': { x: 740, y: 440 },
      'IMEI002': { x: 740, y: 560 },
      'IMSI002': { x: 880, y: 560 },
      'MAC002': { x: 920, y: 440 },
      '9000000001': { x: 180, y: 380 },
      '9000000003': { x: 860, y: 380 },
    };

    let autoCol = 0;
    const flowNodes: Node<EntityNodeData>[] = rawNodes
      .filter((n) => {
        if (typeFilter !== 'ALL' && n.type !== typeFilter) return false;
        if (riskFilter === 'HIGH' && n.risk_score < 70) return false;
        if (riskFilter === 'MEDIUM' && (n.risk_score < 40 || n.risk_score >= 70)) return false;
        if (riskFilter === 'LOW' && n.risk_score >= 40) return false;
        if (searchQuery && !n.id.toLowerCase().includes(searchQuery.toLowerCase())) return false;
        return true;
      })
      .map((n, idx) => {
        const defaultPos = positions[n.id] || { x: (idx % 4) * 260 + 50, y: Math.floor(idx / 4) * 180 + 50 };
        const inPath = activePath.includes(n.id);

        return {
          id: n.id,
          type: 'entityNode',
          position: defaultPos,
          data: {
            id: n.id,
            label: n.label,
            type: n.type,
            riskScore: n.risk_score,
            riskLevel: n.risk_level,
            riskReasons: n.risk_reasons,
            isInPath: inPath,
          },
        };
      });

    const activeNodeIds = new Set(flowNodes.map((fn) => fn.id));

    const flowEdges: Edge[] = rawEdges
      .filter((e) => activeNodeIds.has(e.source) && activeNodeIds.has(e.target))
      .map((e) => {
        const isTx = e.relationship === 'TRANSFERRED_TO';
        const isPathEdge = activePath.length > 1 && 
          activePath.some((node, i) => i < activePath.length - 1 && activePath[i] === e.source && activePath[i + 1] === e.target);

        let strokeColor = '#475569';
        if (isPathEdge) strokeColor = '#f59e0b';
        else if (isTx) strokeColor = '#38bdf8';
        else if (e.relationship?.includes('IMEI') || e.relationship?.includes('MAC')) strokeColor = '#a855f7';

        return {
          id: e.id,
          source: e.source,
          target: e.target,
          label: e.amount ? `₹${e.amount.toLocaleString('en-IN')}` : e.label || e.relationship,
          animated: isTx || isPathEdge,
          style: {
            stroke: strokeColor,
            strokeWidth: isPathEdge ? 3.5 : (isTx ? 2.5 : 1.5),
          },
          labelStyle: {
            fill: isPathEdge ? '#fbbf24' : (isTx ? '#e2e8f0' : '#94a3b8'),
            fontWeight: isTx || isPathEdge ? 700 : 500,
            fontSize: 11,
            fontFamily: 'monospace',
          },
          labelBgStyle: {
            fill: '#090d16',
            fillOpacity: 0.9,
            rx: 4,
            ry: 4,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: strokeColor,
            width: 16,
            height: 16,
          },
        };
      });

    return { flowNodes, flowEdges };
  }, [typeFilter, riskFilter, searchQuery]);

  const loadGraph = async () => {
    try {
      setLoading(true);
      const data = await api.getNetworkGraph(1);
      setGraphRaw(data);

      const { flowNodes, flowEdges } = calculateLayout(data.nodes, data.edges);
      setNodes(flowNodes);
      setEdges(flowEdges);

      // Default select high risk entity
      const defaultEnt = data.nodes.find((n) => n.id === 'A002') || data.nodes[0];
      if (defaultEnt) {
        inspectEntity(defaultEnt.id);
      }
    } catch (err) {
      console.error('Failed to load network graph:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGraph();
  }, []);

  // Update layout when filters change
  useEffect(() => {
    if (graphRaw) {
      const activePath = pathResult ? pathResult.path : [];
      const { flowNodes, flowEdges } = calculateLayout(graphRaw.nodes, graphRaw.edges, activePath);
      setNodes(flowNodes);
      setEdges(flowEdges);
    }
  }, [typeFilter, riskFilter, searchQuery, graphRaw, calculateLayout, pathResult]);

  const inspectEntity = async (entityVal: string) => {
    try {
      const res = await api.lookupEntity(entityVal);
      setSelectedEntityResolution(res);
      const rawNode = graphRaw?.nodes.find((n) => n.id === entityVal);
      setSelectedEntity(rawNode || { id: entityVal, label: entityVal, type: res.entity_type, risk_score: res.risk_score, risk_level: res.risk_level, risk_reasons: res.risk_reasons });
    } catch (e) {
      console.error(e);
    }
  };

  const handleNodeClick = (_: React.MouseEvent, node: Node) => {
    inspectEntity(node.id);
  };

  const handleFindPath = async () => {
    if (!sourceNode || !targetNode) return;
    try {
      setIsFindingPath(true);
      const res = await api.findFraudPath(sourceNode, targetNode);
      setPathResult(res);

      if (graphRaw) {
        const { flowNodes, flowEdges } = calculateLayout(graphRaw.nodes, graphRaw.edges, res.path);
        setNodes(flowNodes);
        setEdges(flowEdges);
      }
    } catch (err: any) {
      alert(err.message || 'No direct transaction path found');
    } finally {
      setIsFindingPath(false);
    }
  };

  const handleClearPath = () => {
    setPathResult(null);
    if (graphRaw) {
      const { flowNodes, flowEdges } = calculateLayout(graphRaw.nodes, graphRaw.edges, []);
      setNodes(flowNodes);
      setEdges(flowEdges);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
            <Network className="w-5 h-5 text-sky-400" />
            Interactive Fraud Network Graph
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Correlated entity relationships: Victims, Bank Accounts, Phone Numbers, Devices, IMEI, MAC, and UPIs.
          </p>
        </div>

        {/* Path Finder Widget */}
        <div className="flex items-center gap-2 bg-dark-900 border border-slate-800 p-2 rounded-xl shadow-lg">
          <Zap className="w-4 h-4 text-amber-400 pl-1" />
          <span className="text-xs font-semibold text-slate-300">Fraud Path:</span>
          
          <input
            type="text"
            value={sourceNode}
            onChange={(e) => setSourceNode(e.target.value.toUpperCase())}
            placeholder="From (V001)"
            className="w-20 bg-dark-950 border border-slate-800 rounded px-2 py-1 text-xs text-slate-100 font-mono text-center focus:border-amber-500 outline-none"
          />
          <span className="text-slate-500 font-bold">→</span>
          <input
            type="text"
            value={targetNode}
            onChange={(e) => setTargetNode(e.target.value.toUpperCase())}
            placeholder="To (A003)"
            className="w-20 bg-dark-950 border border-slate-800 rounded px-2 py-1 text-xs text-slate-100 font-mono text-center focus:border-amber-500 outline-none"
          />

          <button
            onClick={handleFindPath}
            disabled={isFindingPath}
            className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded transition-all shadow-md"
          >
            {isFindingPath ? 'Tracing...' : 'Trace Path'}
          </button>

          {pathResult && (
            <button
              onClick={handleClearPath}
              className="px-2 py-1 text-slate-400 hover:text-slate-200 text-xs hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Path Result Banner if active */}
      {pathResult && (
        <div className="cyber-card p-4 border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-dark-900 to-dark-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 font-mono text-[11px] font-bold border border-amber-500/30">
                RECONSTRUCTED FRAUD PATH ({pathResult.hops} HOPS)
              </span>
              <span className="text-xs text-slate-400">
                Time Span: <strong className="text-slate-200">{pathResult.time_span_minutes?.toFixed(1)} mins</strong>
              </span>
              <span className="text-xs text-slate-400">
                Volume: <strong className="text-amber-400">₹{pathResult.total_amount?.toLocaleString('en-IN')}</strong>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {pathResult.path.map((node: string, idx: number) => (
                <React.Fragment key={idx}>
                  <button
                    onClick={() => inspectEntity(node)}
                    className="px-3 py-1 rounded-lg bg-dark-950 border border-amber-500/40 text-amber-300 font-mono font-bold text-xs hover:border-amber-400 transition-colors"
                  >
                    {node}
                  </button>
                  {idx < pathResult.path.length - 1 && (
                    <ArrowRight className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <RiskBadge level="CRITICAL" score={pathResult.risk_score} />
          </div>
        </div>
      )}

      {/* Filters and Search Bar */}
      <div className="cyber-card p-3 flex flex-wrap items-center justify-between gap-3 bg-dark-900/90">
        <div className="flex items-center gap-2 flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search entity node (A002, IMEI001)..."
            className="w-full bg-dark-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500 font-mono"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-dark-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-300 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Entity Types</option>
            <option value="ACCOUNT">Bank Accounts</option>
            <option value="PHONE">Phone Numbers</option>
            <option value="IMEI">IMEI</option>
            <option value="MAC">MAC Address</option>
            <option value="UPI">UPI IDs</option>
          </select>

          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="bg-dark-950 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-300 focus:outline-none focus:border-sky-500"
          >
            <option value="ALL">All Risk Levels</option>
            <option value="HIGH">High / Critical</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <button
            onClick={loadGraph}
            className="p-1.5 rounded bg-dark-950 border border-slate-800 text-slate-400 hover:text-slate-200"
            title="Reload Graph"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Canvas + Side Panel Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[680px]">
        {/* React Flow Canvas Container */}
        <div className="lg:col-span-3 cyber-card overflow-hidden relative border-slate-800 h-full rounded-xl bg-dark-950">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesStateChange}
            onNodeClick={handleNodeClick}
            nodeTypes={nodeTypes}
            fitView
            minZoom={0.2}
            maxZoom={2.5}
            className="bg-dark-950"
          >
            <Background color="#1e293b" gap={20} size={1.5} variant={BackgroundVariant.Dots} />
            <Controls className="!bg-dark-900 !border-slate-800 !text-slate-300 !fill-slate-300 !rounded-lg" />
            <MiniMap
              className="!bg-dark-900 !border-slate-800 !rounded-lg !overflow-hidden"
              nodeColor={(node) => {
                const data = node.data as EntityNodeData;
                if (data?.riskScore >= 70) return '#ef4444';
                if (data?.riskScore >= 40) return '#f59e0b';
                return '#38bdf8';
              }}
              maskColor="rgba(11, 17, 30, 0.7)"
            />
          </ReactFlow>
        </div>

        {/* Selected Entity Details Side Panel */}
        <div className="cyber-card p-5 overflow-y-auto space-y-4 bg-dark-900 border-slate-800 h-full">
          <div className="pb-3 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Info className="w-4 h-4 text-sky-400" />
              Entity Forensics
            </h3>
            {selectedEntity && (
              <RiskBadge level={selectedEntity.risk_level || 'LOW'} score={selectedEntity.risk_score} />
            )}
          </div>

          {selectedEntity ? (
            <div className="space-y-4">
              {/* Entity Identifier */}
              <div className="bg-dark-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <span className="text-[10px] uppercase font-mono text-slate-500">{selectedEntity.type}</span>
                <h4 className="text-base font-bold text-slate-100 font-mono truncate">{selectedEntity.id || selectedEntity.label}</h4>
              </div>

              {/* Explainable Risk Indicators */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                  Risk Indicators & Grounding:
                </p>
                <div className="p-3 bg-dark-950/80 rounded-lg border border-slate-800 space-y-1.5">
                  {selectedEntity.risk_reasons && selectedEntity.risk_reasons.length > 0 ? (
                    selectedEntity.risk_reasons.map((reason: string, idx: number) => (
                      <p key={idx} className="text-xs text-rose-300/90 flex items-start gap-1.5">
                        <span className="text-rose-500 font-bold">•</span>
                        <span>{reason}</span>
                      </p>
                    ))
                  ) : (
                    <p className="text-xs text-emerald-400">No adverse risk indicators detected.</p>
                  )}
                </div>
              </div>

              {/* Financial Transaction Flows */}
              {selectedEntityResolution?.financial_summary && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-amber-400" />
                    Transaction Movement:
                  </p>
                  <div className="space-y-2 text-xs">
                    {/* Incoming */}
                    {selectedEntityResolution.financial_summary.incoming_transactions?.map((inTx: any, idx: number) => (
                      <div key={idx} className="p-2.5 rounded bg-dark-950 border border-emerald-500/20 text-emerald-300 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-sans">Received from {inTx.from}</span>
                          <span className="font-mono font-bold">₹{inTx.amount.toLocaleString('en-IN')}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">{inTx.timestamp.split(' ')[1] || ''}</span>
                      </div>
                    ))}

                    {/* Outgoing */}
                    {selectedEntityResolution.financial_summary.outgoing_transactions?.map((outTx: any, idx: number) => (
                      <div key={idx} className="p-2.5 rounded bg-dark-950 border border-rose-500/20 text-rose-300 flex items-center justify-between">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-sans">Sent to {outTx.to}</span>
                          <span className="font-mono font-bold">₹{outTx.amount.toLocaleString('en-IN')}</span>
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">{outTx.timestamp.split(' ')[1] || ''}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Cross-Source Connected Entities */}
              {selectedEntityResolution?.resolution_tree && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-300">Connected Entities & Devices:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedEntityResolution.resolution_tree.connected_phone_numbers?.map((p: string) => (
                      <button
                        key={p}
                        onClick={() => inspectEntity(p)}
                        className="px-2 py-0.5 bg-dark-950 hover:bg-slate-800 border border-slate-700 rounded text-[11px] font-mono text-sky-400"
                      >
                        📞 {p}
                      </button>
                    ))}
                    {selectedEntityResolution.resolution_tree.associated_imeis?.map((i: string) => (
                      <button
                        key={i}
                        onClick={() => inspectEntity(i)}
                        className="px-2 py-0.5 bg-dark-950 hover:bg-slate-800 border border-slate-700 rounded text-[11px] font-mono text-purple-400"
                      >
                        📱 {i}
                      </button>
                    ))}
                    {selectedEntityResolution.resolution_tree.associated_mac_addresses?.map((m: string) => (
                      <button
                        key={m}
                        onClick={() => inspectEntity(m)}
                        className="px-2 py-0.5 bg-dark-950 hover:bg-slate-800 border border-slate-700 rounded text-[11px] font-mono text-cyan-400"
                      >
                        🌐 {m}
                      </button>
                    ))}
                    {selectedEntityResolution.resolution_tree.associated_accounts?.map((a: string) => (
                      <button
                        key={a}
                        onClick={() => inspectEntity(a)}
                        className="px-2 py-0.5 bg-dark-950 hover:bg-slate-800 border border-slate-700 rounded text-[11px] font-mono text-amber-400"
                      >
                        💳 {a}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={() => {
                  setSourceNode('V001');
                  setTargetNode(selectedEntity.id || selectedEntity.label);
                  handleFindPath();
                }}
                className="w-full py-2.5 bg-sky-500/15 text-sky-400 border border-sky-500/30 hover:bg-sky-500/25 rounded-lg text-xs font-semibold tracking-wide transition-all shadow-sm"
              >
                Trace Flow to This Node
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Click any entity node on the canvas to inspect its forensic profile.</p>
          )}
        </div>
      </div>
    </div>
  );
};
