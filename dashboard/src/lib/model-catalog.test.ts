import { describe, expect, it } from 'vitest'

import { PROVIDER_TEMPLATES, providerEnv, providerToml } from './model-catalog'

describe('provider catalog output', () => {
  it('keeps server-side OpenAI credentials separate from client variables', () => {
    const openai = PROVIDER_TEMPLATES.find((template) => template.id === 'openai')
    expect(openai).toBeDefined()

    expect(openai?.baseUrlEnv).toBe('MODELGATE_OPENAI_BASE_URL')
    expect(openai?.apiKeyEnv).toBe('MODELGATE_OPENAI_API_KEY')
    expect(providerEnv(openai!)).toContain('export MODELGATE_OPENAI_API_KEY=')
  })

  it('includes the tool response validation policy in generated TOML', () => {
    const template = PROVIDER_TEMPLATES.find((item) => item.toolUse)
    expect(template).toBeDefined()

    expect(providerToml(template!)).toContain('response_validation = "best_effort"')
  })
})
