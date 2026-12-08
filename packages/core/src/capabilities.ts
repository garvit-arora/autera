export interface CapabilityRequirement { name: string; weight: number; minimumLevel: number }
export interface EmployeeCandidate { id: string; capabilities: Readonly<Record<string, number>>; available: boolean; currentWorkload: number }
export interface CapabilityMatch { employeeId: string; score: number; coverage: number; missing: string[] }

export function rankEmployees(requirements: readonly CapabilityRequirement[], employees: readonly EmployeeCandidate[]): CapabilityMatch[] {
  const totalWeight = requirements.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight <= 0) throw new Error("Capability requirements need positive total weight");
  return employees.filter((employee) => employee.available).map((employee) => {
    let earned = 0;
    let covered = 0;
    const missing: string[] = [];
    for (const requirement of requirements) {
      const level = employee.capabilities[requirement.name] ?? 0;
      if (level >= requirement.minimumLevel) covered += requirement.weight;
      else missing.push(requirement.name);
      earned += requirement.weight * Math.min(level / Math.max(requirement.minimumLevel, 1), 1);
    }
    const coverage = covered / totalWeight;
    const workloadPenalty = Math.min(employee.currentWorkload * 0.05, 0.25);
    return { employeeId: employee.id, coverage, missing, score: Math.max(0, earned / totalWeight - workloadPenalty) };
  }).sort((a, b) => b.score - a.score || a.employeeId.localeCompare(b.employeeId));
}
