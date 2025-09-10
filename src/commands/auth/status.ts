import {Command, Flags} from '@oclif/core'
import chalk from 'chalk'
import * as fs from 'fs-extra'
import * as path from 'path'
import * as os from 'os'

export default class AuthStatus extends Command {
  static description = 'Show current authentication status'
  
  static examples = [
    '<%= config.bin %> <%= command.id %>',
    '<%= config.bin %> <%= command.id %> --profile production',
  ]

  static flags = {
    profile: Flags.string({
      char: 'p',
      description: 'Profile name to check',
      default: 'default',
    }),
  }

  async run(): Promise<void> {
    const {flags} = await this.parse(AuthStatus)
    
    const configDir = path.join(os.homedir(), '.specify')
    const credentialsFile = path.join(configDir, 'credentials')
    
    if (!await fs.pathExists(credentialsFile)) {
      this.log(chalk.red('❌ Not authenticated'))
      this.log(chalk.blue('💡 Run `spec auth login` to authenticate'))
      return
    }

    try {
      const content = await fs.readFile(credentialsFile, 'utf8')
      const credentials = JSON.parse(content)
      
      if (credentials[flags.profile]) {
        const profile = credentials[flags.profile]
        this.log(chalk.green(`✅ Authenticated with profile: ${flags.profile}`))
        this.log(chalk.gray(`   Created: ${new Date(profile.createdAt).toLocaleString()}`))
        this.log(chalk.gray(`   API Key: ${profile.apiKey.substring(0, 8)}...`))
      } else {
        this.log(chalk.red(`❌ Profile '${flags.profile}' not found`))
        this.log(chalk.blue('💡 Available profiles:'))
        Object.keys(credentials).forEach(profileName => {
          this.log(chalk.blue(`   - ${profileName}`))
        })
      }
    } catch (error) {
      this.error(`Failed to check status: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }
}
