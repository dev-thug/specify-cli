import {Command} from '@oclif/core'
import chalk from 'chalk'
import * as fs from 'fs-extra'
import * as path from 'path'

export default class WorkspaceStatus extends Command {
  static description = 'Show current workspace status and configuration'
  
  static examples = [
    '<%= config.bin %> <%= command.id %>',
  ]

  async run(): Promise<void> {
    const workspaceConfigFile = path.join(process.cwd(), '.specify.json')
    
    if (!await fs.pathExists(workspaceConfigFile)) {
      this.log(chalk.red('❌ No Specify workspace found in current directory'))
      this.log(chalk.blue('💡 Run `spec workspace init` to initialize a workspace'))
      return
    }

    try {
      const content = await fs.readFile(workspaceConfigFile, 'utf8')
      const config = JSON.parse(content)
      
      this.log(chalk.green('✅ Specify Workspace Status'))
      this.log('')
      this.log(chalk.bold('Project Information:'))
      this.log(`  Name: ${config.name}`)
      this.log(`  Template: ${config.template}`)
      this.log(`  Version: ${config.version}`)
      this.log(`  Created: ${new Date(config.createdAt).toLocaleString()}`)
      this.log('')
      
      // Check for specifications
      const specsDir = path.join(process.cwd(), 'specs')
      if (await fs.pathExists(specsDir)) {
        const specFiles = await fs.readdir(specsDir)
        const mdFiles = specFiles.filter(file => file.endsWith('.md'))
        
        this.log(chalk.bold('Specifications:'))
        if (mdFiles.length > 0) {
          mdFiles.forEach(file => {
            this.log(chalk.green(`  ✅ specs/${file}`))
          })
        } else {
          this.log(chalk.yellow('  ⚠️  No specification files found'))
        }
        this.log('')
      }
      
      // Check for documentation
      const docsDir = path.join(process.cwd(), 'docs')
      if (await fs.pathExists(docsDir)) {
        const docFiles = await fs.readdir(docsDir)
        this.log(chalk.bold('Documentation:'))
        if (docFiles.length > 0) {
          docFiles.forEach(file => {
            this.log(chalk.green(`  📄 docs/${file}`))
          })
        } else {
          this.log(chalk.yellow('  ⚠️  No documentation files found'))
        }
        this.log('')
      }
      
      // Show integrations
      this.log(chalk.bold('Integrations:'))
      if (config.integrations?.mcp?.length > 0) {
        this.log(chalk.green(`  MCP Servers: ${config.integrations.mcp.length} configured`))
      } else {
        this.log(chalk.gray('  MCP Servers: None configured'))
      }
      
      if (config.integrations?.notion) {
        this.log(chalk.green('  Notion: Connected'))
      } else {
        this.log(chalk.gray('  Notion: Not connected'))
      }
      
    } catch (error) {
      this.error(`Failed to read workspace status: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }
}
