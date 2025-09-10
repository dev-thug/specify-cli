import * as fs from 'fs-extra'
import * as path from 'path'

export interface WorkspaceConfig {
  name: string
  template: string
  version: string
  createdAt: string
  specifications: Record<string, any>
  rules: any[]
  integrations: {
    mcp: any[]
    notion: any
  }
}

export class WorkspaceManager {
  private static configFile = '.specify.json'

  static async isWorkspace(directory = process.cwd()): Promise<boolean> {
    const configPath = path.join(directory, this.configFile)
    return fs.pathExists(configPath)
  }

  static async getConfig(directory = process.cwd()): Promise<WorkspaceConfig | null> {
    try {
      const configPath = path.join(directory, this.configFile)
      if (!await fs.pathExists(configPath)) {
        return null
      }

      const content = await fs.readFile(configPath, 'utf8')
      return JSON.parse(content)
    } catch {
      return null
    }
  }

  static async requireWorkspace(directory = process.cwd()): Promise<WorkspaceConfig> {
    const config = await this.getConfig(directory)
    if (!config) {
      throw new Error('No Specify workspace found. Run `spec workspace init` to initialize a workspace.')
    }
    return config
  }

  static async updateConfig(config: WorkspaceConfig, directory = process.cwd()): Promise<void> {
    const configPath = path.join(directory, this.configFile)
    await fs.writeFile(configPath, JSON.stringify(config, null, 2))
  }

  static async getSpecFiles(directory = process.cwd()): Promise<string[]> {
    const specsDir = path.join(directory, 'specs')
    if (!await fs.pathExists(specsDir)) {
      return []
    }

    const files = await fs.readdir(specsDir)
    return files
      .filter(file => file.endsWith('.md'))
      .map(file => path.join(specsDir, file))
  }

  static async getDocsFiles(directory = process.cwd()): Promise<string[]> {
    const docsDir = path.join(directory, 'docs')
    if (!await fs.pathExists(docsDir)) {
      return []
    }

    const files = await fs.readdir(docsDir)
    return files
      .filter(file => file.endsWith('.md') || file.endsWith('.pdf'))
      .map(file => path.join(docsDir, file))
  }
}
