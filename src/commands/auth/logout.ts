import {Command, Flags} from '@oclif/core'
import chalk from 'chalk'
import * as fs from 'fs-extra'
import * as path from 'path'
import * as os from 'os'

export default class AuthLogout extends Command {
  static description = 'Remove authentication credentials'
  
  static examples = [
    '<%= config.bin %> <%= command.id %>',
    '<%= config.bin %> <%= command.id %> --profile production',
  ]

  static flags = {
    profile: Flags.string({
      char: 'p',
      description: 'Profile name to logout from',
      default: 'default',
    }),
    all: Flags.boolean({
      char: 'a',
      description: 'Logout from all profiles',
      default: false,
    }),
  }

  async run(): Promise<void> {
    const {flags} = await this.parse(AuthLogout)
    
    const configDir = path.join(os.homedir(), '.specify')
    const credentialsFile = path.join(configDir, 'credentials')
    
    if (!await fs.pathExists(credentialsFile)) {
      this.log(chalk.yellow('⚠️  No credentials found'))
      return
    }

    try {
      const content = await fs.readFile(credentialsFile, 'utf8')
      let credentials = JSON.parse(content)
      
      if (flags.all) {
        credentials = {}
        await fs.writeFile(credentialsFile, JSON.stringify(credentials, null, 2))
        this.log(chalk.green('✅ Logged out from all profiles'))
      } else {
        if (credentials[flags.profile]) {
          delete credentials[flags.profile]
          await fs.writeFile(credentialsFile, JSON.stringify(credentials, null, 2))
          this.log(chalk.green(`✅ Logged out from profile: ${flags.profile}`))
        } else {
          this.log(chalk.yellow(`⚠️  Profile '${flags.profile}' not found`))
        }
      }
    } catch (error) {
      this.error(`Failed to logout: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }
}
