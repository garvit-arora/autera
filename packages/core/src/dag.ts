export interface DagNode { id: string; dependencies: readonly string[] }

export function topologicalSort<T extends DagNode>(nodes: readonly T[]): T[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  if (byId.size !== nodes.length) throw new Error("Task IDs must be unique");

  const indegree = new Map(nodes.map((node) => [node.id, 0]));
  const dependents = new Map<string, string[]>();
  for (const node of nodes) {
    for (const dependency of node.dependencies) {
      if (!byId.has(dependency)) throw new Error(`Unknown dependency: ${dependency}`);
      if (dependency === node.id) throw new Error(`Task ${node.id} cannot depend on itself`);
      indegree.set(node.id, (indegree.get(node.id) ?? 0) + 1);
      dependents.set(dependency, [...(dependents.get(dependency) ?? []), node.id]);
    }
  }

  const ready = nodes.filter((node) => indegree.get(node.id) === 0).map((node) => node.id).sort();
  const result: T[] = [];
  while (ready.length > 0) {
    const id = ready.shift();
    if (!id) break;
    const node = byId.get(id);
    if (!node) throw new Error("DAG index corruption");
    result.push(node);
    for (const dependent of dependents.get(id) ?? []) {
      const next = (indegree.get(dependent) ?? 0) - 1;
      indegree.set(dependent, next);
      if (next === 0) {
        ready.push(dependent);
        ready.sort();
      }
    }
  }
  if (result.length !== nodes.length) throw new Error("Task dependency graph contains a cycle");
  return result;
}
