import {Command, Flags} from '@oclif/core'
import inquirer from 'inquirer'
import chalk from 'chalk'
import ora from 'ora'
import * as fs from 'fs-extra'
import * as path from 'path'
import * as os from 'os'

export default class AuthLogin extends Command {
  static description = 'Authenticate with Specify.app and configure API key'
  
  static examples = [
    '<%= config.bin %> <%= command.id %>',
    '<%= config.bin %> <%= command.id %> --api-key YOUR_API_KEY',
  ]

  static flags = {
    'api-key': Flags.string({
      char: 'k',
      description: 'API key for authentication',
    }),
    profile: Flags.string({
      char: 'p',
      description: 'Profile name for multiple configurations',
      default: 'default',
    }),
  }

  async run(): Promise<void> {
    const {flags} = await this.parse(AuthLogin)
    
    let apiKey = flags['api-key']
    
    if (!apiKey) {
      const response = await inquirer.prompt([
        {
          type: 'password',
          name: 'apiKey',
          message: 'Enter your Specify.app API key:',
          mask: '*',
        },
      ])
      apiKey = response.apiKey
    }

    if (!apiKey) {
      this.error('API key is required')
    }

    const spinner = ora('Validating API key...').start()
    
    try {
      // TODO: Implement actual API validation
      await this.validateApiKey(apiKey)
      
      // Save credentials
      await this.saveCredentials(apiKey, flags.profile)
      
      spinner.succeed('Authentication successful!')
      this.log(chalk.green(`✅ Successfully authenticated with profile: ${flags.profile}`))
      this.log(chalk.blue('💡 You can now use Specify CLI commands'))
      
    } catch (error) {
      spinner.fail('Authentication failed')
      this.error(`Failed to authenticate: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private async validateApiKey(apiKey: string): Promise<void> {
    // TODO: Implement actual API validation against Specify.app backend
    // For now, just simulate validation
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    if (apiKey.length < 10) {
      throw new Error('Invalid API key format')
    }
  }

  private async saveCredentials(apiKey: string, profile: string): Promise<void> {
    const configDir = path.join(os.homedir(), '.specify')
    const credentialsFile = path.join(configDir, 'credentials')
    
    await fs.ensureDir(configDir)
    
    let credentials: Record<string, any> = {}
    
    if (await fs.pathExists(credentialsFile)) {
      try {
        const content = await fs.readFile(credentialsFile, 'utf8')
        credentials = JSON.parse(content)
      } catch {
        // Ignore parse errors, start fresh
      }
    }
    
    credentials[profile] = {
      apiKey,
      createdAt: new Date().toISOString(),
    }
    
    await fs.writeFile(credentialsFile, JSON.stringify(credentials, null, 2))
    await fs.chmod(credentialsFile, 0o600) // Secure file permissions
  }
}
