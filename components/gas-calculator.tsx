'use client'

import { useState, useMemo } from 'react'

const TANK_CAPACITY_GALLONS = 13.47
const AUTONOMY_BY_CYCLE = {
  NEDC: 970,
  WLTP: 900,
} as const
type TestCycle = keyof typeof AUTONOMY_BY_CYCLE

interface CalculatorState {
  priceRegular: string
  priceExtra: string
  currentAutonomy: string
}

interface ScenarioResult {
  totalGallons: number
  gallonsExtra: number
  gallonsRegular: number
  costExtra: number
  costRegular: number
  totalCost: number
  savings: number
  savingsPercent: number
}

type CalculationResult =
  | { fullTank: true }
  | {
      fullTank: false
      kmMissing: number
      gallonsNeeded: number
      scenario100: ScenarioResult
      scenario60_40: ScenarioResult
      scenario50_50: ScenarioResult
    }

export default function GasCalculator() {
  const [testCycle, setTestCycle] = useState<TestCycle>('NEDC')
  const totalAutonomy = AUTONOMY_BY_CYCLE[testCycle]
  const fuelEfficiency = totalAutonomy / TANK_CAPACITY_GALLONS
  const [inputs, setInputs] = useState<CalculatorState>({
    priceRegular: '',
    priceExtra: '',
    currentAutonomy: '',
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  
  const [expandedScenarios, setExpandedScenarios] = useState<{
    scenario100: boolean
    scenario60_40: boolean
    scenario50_50: boolean
  }>({
    scenario100: true,
    scenario60_40: true,
    scenario50_50: true,
  })

  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value)
  }

  const formatGallons = (value: number): string => {
    return `${value.toFixed(2)} gal`
  }

  const formatMoneyInput = (value: string): string => {
    // Remove all non-digit characters
    const digitsOnly = value.replace(/\D/g, '')
    if (!digitsOnly) return ''
    
    // Add thousand separators with points
    return digitsOnly.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  }

  const unformatMoneyInput = (value: string): string => {
    // Remove all dots (thousand separators)
    return value.replace(/\./g, '')
  }

  const validateInputs = (): { isValid: boolean; errors: Record<string, string> } => {
    const newErrors: Record<string, string> = {}

    const priceReg = parseFloat(unformatMoneyInput(inputs.priceRegular))
    const priceEx = parseFloat(unformatMoneyInput(inputs.priceExtra))
    const autonomy = parseFloat(inputs.currentAutonomy)

    if (!inputs.priceRegular || isNaN(priceReg) || priceReg <= 0) {
      newErrors.priceRegular = 'Precio debe ser mayor a 0'
    }

    if (!inputs.priceExtra || isNaN(priceEx) || priceEx <= 0) {
      newErrors.priceExtra = 'Precio debe ser mayor a 0'
    }

    if (!inputs.currentAutonomy || isNaN(autonomy) || autonomy < 0) {
      newErrors.currentAutonomy = 'Autonomía no puede ser menor a 0 km'
    }

    if (!isNaN(autonomy) && autonomy > totalAutonomy) {
      newErrors.currentAutonomy = `Autonomía no puede ser mayor a ${totalAutonomy} km`
    }

    return {
      isValid: Object.keys(newErrors).length === 0,
      errors: newErrors,
    }
  }

  const calculations = useMemo<CalculationResult | null>(() => {
    const validation = validateInputs()
    setErrors(validation.errors)

    if (!validation.isValid) {
      return null
    }

    const autonomy = parseFloat(inputs.currentAutonomy)
    const priceReg = parseFloat(unformatMoneyInput(inputs.priceRegular))
    const priceEx = parseFloat(unformatMoneyInput(inputs.priceExtra))

    if (autonomy === totalAutonomy) {
      return { fullTank: true }
    }

    const kmMissing = totalAutonomy - autonomy
    const gallonsNeeded = kmMissing / fuelEfficiency

    const scenario100: ScenarioResult = {
      totalGallons: gallonsNeeded,
      gallonsExtra: gallonsNeeded,
      gallonsRegular: 0,
      costExtra: gallonsNeeded * priceEx,
      costRegular: 0,
      totalCost: gallonsNeeded * priceEx,
      savings: 0,
      savingsPercent: 0,
    }

    const scenario60_40: ScenarioResult = {
      totalGallons: gallonsNeeded,
      gallonsExtra: gallonsNeeded * 0.6,
      gallonsRegular: gallonsNeeded * 0.4,
      costExtra: gallonsNeeded * 0.6 * priceEx,
      costRegular: gallonsNeeded * 0.4 * priceReg,
      totalCost: gallonsNeeded * 0.6 * priceEx + gallonsNeeded * 0.4 * priceReg,
      savings: 0,
      savingsPercent: 0,
    }

    scenario60_40.savings = scenario100.totalCost - scenario60_40.totalCost
    scenario60_40.savingsPercent =
      (scenario60_40.savings / scenario100.totalCost) * 100

    const scenario50_50: ScenarioResult = {
      totalGallons: gallonsNeeded,
      gallonsExtra: gallonsNeeded * 0.5,
      gallonsRegular: gallonsNeeded * 0.5,
      costExtra: gallonsNeeded * 0.5 * priceEx,
      costRegular: gallonsNeeded * 0.5 * priceReg,
      totalCost: gallonsNeeded * 0.5 * priceEx + gallonsNeeded * 0.5 * priceReg,
      savings: 0,
      savingsPercent: 0,
    }

    scenario50_50.savings = scenario100.totalCost - scenario50_50.totalCost
    scenario50_50.savingsPercent =
      (scenario50_50.savings / scenario100.totalCost) * 100

    return {
      fullTank: false,
      kmMissing,
      gallonsNeeded,
      scenario100,
      scenario60_40,
      scenario50_50,
    }
  }, [inputs, testCycle])

  const handleInputChange = (field: keyof CalculatorState, value: string) => {
    // Format price inputs with thousand separators
    if (field === 'priceRegular' || field === 'priceExtra') {
      value = formatMoneyInput(value)
    }
    setInputs((prev) => ({ ...prev, [field]: value }))
  }

  const toggleScenario = (scenario: keyof typeof expandedScenarios) => {
    setExpandedScenarios((prev) => ({
      ...prev,
      [scenario]: !prev[scenario],
    }))
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center border-b-2 border-primary pb-6">
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
            Calculadora de Gasolina
          </h1>
          <p className="text-lg text-muted-foreground">Deepal S05 REEV</p>
        </div>

        {/* Vehicle Info */}
        <div className="bg-card rounded-lg border border-border p-6 mb-8 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Especificaciones del Vehículo
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Vehículo</p>
              <p className="font-semibold text-foreground">Deepal S05 REEV</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Capacidad Tanque</p>
              <p className="font-semibold text-foreground">{TANK_CAPACITY_GALLONS} gal</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Autonomía Gasolina ({testCycle})</p>
              <p className="font-semibold text-foreground">{totalAutonomy} km</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Rendimiento</p>
              <p className="font-semibold text-foreground">{fuelEfficiency.toFixed(2)} km/gal</p>
            </div>
          </div>
        </div>

        {/* Input Section */}
        <div className="bg-card rounded-lg border border-border p-6 mb-8 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground mb-6">
            Datos de Entrada
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <label htmlFor="test-cycle" className="block text-sm font-medium text-foreground mb-2">
                Ciclo de prueba
              </label>
              <select
                id="test-cycle"
                value={testCycle}
                onChange={(event) => setTestCycle(event.target.value as TestCycle)}
                className="w-full px-3 py-2 bg-input border border-border rounded-lg text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="NEDC">NEDC · 970 km</option>
                <option value="WLTP">WLTP · 900 km</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Precio Gasolina Corriente
              </label>
              <div className="flex items-center border border-border rounded-lg overflow-hidden">
                <span className="px-3 text-muted-foreground font-semibold">$</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={inputs.priceRegular}
                  onChange={(e) =>
                    handleInputChange('priceRegular', e.target.value)
                  }
                  placeholder="15.420"
                  className="flex-1 px-3 py-2 bg-input border-0 text-foreground outline-none"
                />
              </div>
              {errors.priceRegular && (
                <p className="text-sm text-red-600 mt-1">{errors.priceRegular}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Precio Gasolina Extra
              </label>
              <div className="flex items-center border border-border rounded-lg overflow-hidden">
                <span className="px-3 text-muted-foreground font-semibold">$</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={inputs.priceExtra}
                  onChange={(e) =>
                    handleInputChange('priceExtra', e.target.value)
                  }
                  placeholder="19.410"
                  className="flex-1 px-3 py-2 bg-input border-0 text-foreground outline-none"
                />
              </div>
              {errors.priceExtra && (
                <p className="text-sm text-red-600 mt-1">{errors.priceExtra}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Autonomía Actual Restante
              </label>
              <div className="flex items-center border border-border rounded-lg overflow-hidden">
                <input
                  type="number"
                  value={inputs.currentAutonomy}
                  onChange={(e) =>
                    handleInputChange('currentAutonomy', e.target.value)
                  }
                  placeholder="0"
                  className="flex-1 px-3 py-2 bg-input border-0 text-foreground outline-none"
                />
                <span className="px-3 text-muted-foreground font-semibold">km</span>
              </div>
              {errors.currentAutonomy && (
                <p className="text-sm text-red-600 mt-1">
                  {errors.currentAutonomy}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Results */}
        {calculations && 'fullTank' in calculations && calculations.fullTank ? (
          <div className="bg-blue-50 border-2 border-primary rounded-lg p-6 mb-8">
            <p className="text-lg font-semibold text-primary text-center">
              ✓ El tanque está completo. No es necesario cargar gasolina.
            </p>
          </div>
        ) : calculations && 'kmMissing' in calculations ? (
          <>
            {/* Auto Calculations */}
            <div className="bg-card rounded-lg border border-border p-6 mb-8 shadow-sm">
              <h2 className="text-lg font-semibold text-foreground mb-4">
                Cálculos Automáticos
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <p className="text-sm text-muted-foreground">
                    Kilómetros Faltantes
                  </p>
                  <p className="text-2xl font-bold text-primary">
                    {calculations.kmMissing.toFixed(2)} km
                  </p>
                </div>
                <div className="bg-primary text-white rounded-lg p-4">
                  <p className="text-sm text-blue-100">
                    Galones Necesarios
                  </p>
                  <p className="text-2xl font-bold">
                    {formatGallons(calculations.gallonsNeeded)}
                  </p>
                </div>
              </div>
            </div>

            {/* Scenarios */}
            <div className="space-y-6 mb-8">
              {/* Scenario 1: 100% Extra */}
              <div className="bg-card rounded-lg border border-border shadow-sm">
                <button
                  onClick={() => toggleScenario('scenario100')}
                  className="w-full flex items-center justify-between p-6 hover:bg-secondary transition-colors"
                >
                  <h3 className="text-lg font-semibold text-foreground">
                    Escenario 1: 100% Gasolina Extra
                  </h3>
                  <svg
                    className={`w-5 h-5 text-foreground transition-transform ${
                      expandedScenarios.scenario100 ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 14l-7 7m0 0l-7-7m7 7V3"
                    />
                  </svg>
                </button>
                {expandedScenarios.scenario100 && (
                  <div className="border-t border-border p-6 pt-6">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Total Galones</p>
                        <p className="font-semibold text-foreground">
                          {formatGallons(calculations.scenario100.totalGallons)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Galones Extra</p>
                        <p className="font-semibold text-foreground">
                          {formatGallons(calculations.scenario100.gallonsExtra)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Galones Corriente</p>
                        <p className="font-semibold text-foreground">
                          {formatGallons(calculations.scenario100.gallonsRegular)}
                        </p>
                      </div>
                      <div className="bg-primary text-white rounded-lg p-3 flex flex-col justify-center">
                        <p className="text-xs text-blue-100">Total a Pagar</p>
                        <p className="font-bold text-lg">
                          {formatCurrency(calculations.scenario100.totalCost)}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Scenario 2: 60/40 */}
              <div className="bg-card rounded-lg border border-border shadow-sm">
                <button
                  onClick={() => toggleScenario('scenario60_40')}
                  className="w-full flex items-center justify-between p-6 hover:bg-secondary transition-colors"
                >
                  <h3 className="text-lg font-semibold text-foreground">
                    Escenario 2: 60% Extra + 40% Corriente
                  </h3>
                  <svg
                    className={`w-5 h-5 text-foreground transition-transform ${
                      expandedScenarios.scenario60_40 ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 14l-7 7m0 0l-7-7m7 7V3"
                    />
                  </svg>
                </button>
                {expandedScenarios.scenario60_40 && (
                  <div className="border-t border-border p-6 pt-6">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Total Galones</p>
                        <p className="font-semibold text-foreground">
                          {formatGallons(calculations.scenario60_40.totalGallons)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Galones Extra</p>
                        <p className="font-semibold text-foreground">
                          {formatGallons(calculations.scenario60_40.gallonsExtra)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Galones Corriente</p>
                        <p className="font-semibold text-foreground">
                          {formatGallons(calculations.scenario60_40.gallonsRegular)}
                        </p>
                      </div>
                      <div className="bg-accent text-white rounded-lg p-3 flex flex-col justify-center">
                        <p className="text-xs text-green-100">Total a Pagar</p>
                        <p className="font-bold text-lg">
                          {formatCurrency(calculations.scenario60_40.totalCost)}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
                      <div className="bg-green-50 rounded-lg p-3">
                        <p className="text-sm text-muted-foreground">Ahorro</p>
                        <p className="font-bold text-green-700">
                          {formatCurrency(calculations.scenario60_40.savings)}
                        </p>
                      </div>
                      <div className="bg-green-50 rounded-lg p-3">
                        <p className="text-sm text-muted-foreground">% Ahorro</p>
                        <p className="font-bold text-green-700">
                          {calculations.scenario60_40.savingsPercent.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Scenario 3: 50/50 */}
              <div className="bg-card rounded-lg border border-border shadow-sm">
                <button
                  onClick={() => toggleScenario('scenario50_50')}
                  className="w-full flex items-center justify-between p-6 hover:bg-secondary transition-colors"
                >
                  <h3 className="text-lg font-semibold text-foreground">
                    Escenario 3: 50% Extra + 50% Corriente
                  </h3>
                  <svg
                    className={`w-5 h-5 text-foreground transition-transform ${
                      expandedScenarios.scenario50_50 ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 14l-7 7m0 0l-7-7m7 7V3"
                    />
                  </svg>
                </button>
                {expandedScenarios.scenario50_50 && (
                  <div className="border-t border-border p-6 pt-6">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Total Galones</p>
                        <p className="font-semibold text-foreground">
                          {formatGallons(calculations.scenario50_50.totalGallons)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Galones Extra</p>
                        <p className="font-semibold text-foreground">
                          {formatGallons(calculations.scenario50_50.gallonsExtra)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Galones Corriente</p>
                        <p className="font-semibold text-foreground">
                          {formatGallons(calculations.scenario50_50.gallonsRegular)}
                        </p>
                      </div>
                      <div className="bg-accent text-white rounded-lg p-3 flex flex-col justify-center">
                        <p className="text-xs text-green-100">Total a Pagar</p>
                        <p className="font-bold text-lg">
                          {formatCurrency(calculations.scenario50_50.totalCost)}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border">
                      <div className="bg-green-50 rounded-lg p-3">
                        <p className="text-sm text-muted-foreground">Ahorro</p>
                        <p className="font-bold text-green-700">
                          {formatCurrency(calculations.scenario50_50.savings)}
                        </p>
                      </div>
                      <div className="bg-green-50 rounded-lg p-3">
                        <p className="text-sm text-muted-foreground">% Ahorro</p>
                        <p className="font-bold text-green-700">
                          {calculations.scenario50_50.savingsPercent.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Money Breakdown */}
            <div className="bg-card rounded-lg border border-border p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-foreground mb-6">
                Desglose de Dinero por Tipo de Gasolina
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {/* Escenario 1 */}
                <div className="border border-border rounded-lg p-4">
                  <h3 className="font-semibold text-foreground mb-3">
                    Escenario 1 (100% Extra)
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <span className="text-sm text-muted-foreground">Extra:</span>
                      <span className="font-semibold text-foreground">
                        {formatCurrency(
                          calculations.scenario100.costExtra
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <span className="text-sm text-muted-foreground">Corriente:</span>
                      <span className="font-semibold text-foreground">
                        {formatCurrency(
                          calculations.scenario100.costRegular
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2 bg-blue-50 px-2 py-1 rounded">
                      <span className="text-sm font-semibold text-foreground">
                        Total:
                      </span>
                      <span className="font-bold text-primary">
                        {formatCurrency(
                          calculations.scenario100.totalCost
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Escenario 2 */}
                <div className="border border-border rounded-lg p-4">
                  <h3 className="font-semibold text-foreground mb-3">
                    Escenario 2 (60/40)
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <span className="text-sm text-muted-foreground">Extra:</span>
                      <span className="font-semibold text-foreground">
                        {formatCurrency(
                          calculations.scenario60_40.costExtra
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <span className="text-sm text-muted-foreground">Corriente:</span>
                      <span className="font-semibold text-foreground">
                        {formatCurrency(
                          calculations.scenario60_40.costRegular
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2 bg-green-50 px-2 py-1 rounded">
                      <span className="text-sm font-semibold text-foreground">
                        Total:
                      </span>
                      <span className="font-bold text-accent">
                        {formatCurrency(
                          calculations.scenario60_40.totalCost
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Escenario 3 */}
                <div className="border border-border rounded-lg p-4">
                  <h3 className="font-semibold text-foreground mb-3">
                    Escenario 3 (50/50)
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <span className="text-sm text-muted-foreground">Extra:</span>
                      <span className="font-semibold text-foreground">
                        {formatCurrency(
                          calculations.scenario50_50.costExtra
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pb-2 border-b border-border">
                      <span className="text-sm text-muted-foreground">Corriente:</span>
                      <span className="font-semibold text-foreground">
                        {formatCurrency(
                          calculations.scenario50_50.costRegular
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2 bg-green-50 px-2 py-1 rounded">
                      <span className="text-sm font-semibold text-foreground">
                        Total:
                      </span>
                      <span className="font-bold text-accent">
                        {formatCurrency(
                          calculations.scenario50_50.totalCost
                        )}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}
