import * as fs from 'fs-extra'
import * as path from 'path'
import * as os from 'os'

export interface Profile {
  apiKey: string
  createdAt: string
}

export class AuthManager {
  private static configDir = path.join(os.homedir(), '.specify')
  private static credentialsFile = path.join(AuthManager.configDir, 'credentials')

  static async getProfile(profileName = 'default'): Promise<Profile | null> {
    try {
      if (!await fs.pathExists(this.credentialsFile)) {
        return null
      }

      const content = await fs.readFile(this.credentialsFile, 'utf8')
      const credentials = JSON.parse(content)
      
      return credentials[profileName] || null
    } catch {
      return null
    }
  }

  static async getApiKey(profileName = 'default'): Promise<string | null> {
    const profile = await this.getProfile(profileName)
    return profile?.apiKey || null
  }

  static async isAuthenticated(profileName = 'default'): Promise<boolean> {
    const apiKey = await this.getApiKey(profileName)
    return !!apiKey
  }

  static async requireAuth(profileName = 'default'): Promise<string> {
    const apiKey = await this.getApiKey(profileName)
    if (!apiKey) {
      throw new Error(`Not authenticated with profile '${profileName}'. Run 'spec auth login' first.`)
    }
    return apiKey
  }

  static async listProfiles(): Promise<string[]> {
    try {
      if (!await fs.pathExists(this.credentialsFile)) {
        return []
      }

      const content = await fs.readFile(this.credentialsFile, 'utf8')
      const credentials = JSON.parse(content)
      
      return Object.keys(credentials)
    } catch {
      return []
    }
  }
}
