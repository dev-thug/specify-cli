import {Command, Flags} from '@oclif/core'
import inquirer from 'inquirer'
import chalk from 'chalk'
import ora from 'ora'
import * as fs from 'fs-extra'
import * as path from 'path'

export default class WorkspaceInit extends Command {
  static description = 'Initialize a new Specify workspace in the current directory'
  
  static examples = [
    '<%= config.bin %> <%= command.id %>',
    '<%= config.bin %> <%= command.id %> --name "My Project" --template web-app',
  ]

  static flags = {
    name: Flags.string({
      char: 'n',
      description: 'Project name',
    }),
    template: Flags.string({
      char: 't',
      description: 'Project template (web-app, mobile-app, api, cli)',
      options: ['web-app', 'mobile-app', 'api', 'cli'],
    }),
    force: Flags.boolean({
      char: 'f',
      description: 'Overwrite existing workspace configuration',
      default: false,
    }),
  }

  async run(): Promise<void> {
    const {flags} = await this.parse(WorkspaceInit)
    
    const workspaceConfigFile = path.join(process.cwd(), '.specify.json')
    
    if (await fs.pathExists(workspaceConfigFile) && !flags.force) {
      this.error('Workspace already initialized. Use --force to overwrite.')
    }

    let projectName = flags.name
    let template = flags.template
    
    if (!projectName || !template) {
      const responses = await inquirer.prompt([
        {
          type: 'input',
          name: 'projectName',
          message: 'Project name:',
          default: path.basename(process.cwd()),
          when: () => !projectName,
        },
        {
          type: 'list',
          name: 'template',
          message: 'Select project template:',
          choices: [
            { name: 'Web Application', value: 'web-app' },
            { name: 'Mobile Application', value: 'mobile-app' },
            { name: 'API/Backend Service', value: 'api' },
            { name: 'CLI Tool', value: 'cli' },
          ],
          when: () => !template,
        },
      ])
      
      projectName = projectName || responses.projectName
      template = template || responses.template
    }

    const spinner = ora('Initializing workspace...').start()
    
    try {
      const workspaceConfig = {
        name: projectName,
        template,
        version: '1.0.0',
        createdAt: new Date().toISOString(),
        specifications: {},
        rules: [],
        integrations: {
          mcp: [],
          notion: null,
        },
      }
      
      await fs.writeFile(workspaceConfigFile, JSON.stringify(workspaceConfig, null, 2))
      
      // Create basic directory structure
      await fs.ensureDir(path.join(process.cwd(), 'specs'))
      await fs.ensureDir(path.join(process.cwd(), 'docs'))
      await fs.ensureDir(path.join(process.cwd(), '.specify', 'prompts'))
      
      // Create initial specification template
      const initialSpec = this.getTemplateSpec(template as string, projectName)
      await fs.writeFile(
        path.join(process.cwd(), 'specs', 'project.md'),
        initialSpec
      )
      
      spinner.succeed('Workspace initialized successfully!')
      this.log(chalk.green(`✅ Initialized Specify workspace: ${projectName}`))
      this.log(chalk.blue('📁 Created directories: specs/, docs/, .specify/'))
      this.log(chalk.blue('📄 Created initial specification: specs/project.md'))
      this.log(chalk.yellow('💡 Next steps:'))
      this.log(chalk.yellow('   1. Edit specs/project.md to define your requirements'))
      this.log(chalk.yellow('   2. Run `spec generate prd` to create detailed specifications'))
      
    } catch (error) {
      spinner.fail('Failed to initialize workspace')
      this.error(`Initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private getTemplateSpec(template: string, projectName?: string): string {
    const templates = {
      'web-app': `# ${projectName || 'Web Application'} Specification

## 1. Project Overview
- **Type**: Web Application
- **Target Users**: [Define your target audience]
- **Core Purpose**: [What problem does this solve?]

## 2. Functional Requirements
- [ ] User authentication and authorization
- [ ] Responsive web design
- [ ] Core feature 1
- [ ] Core feature 2

## 3. Technical Requirements
- **Frontend**: React/Vue.js/Angular
- **Backend**: Node.js/Python/Java
- **Database**: PostgreSQL/MongoDB
- **Deployment**: AWS/Vercel/Netlify

## 4. Non-Functional Requirements
- Performance: Page load time < 3s
- Security: HTTPS, input validation
- Scalability: Support 1000+ concurrent users
`,
      'mobile-app': `# ${projectName || 'Mobile Application'} Specification

## 1. Project Overview
- **Type**: Mobile Application
- **Platforms**: iOS, Android
- **Target Users**: [Define your target audience]

## 2. Functional Requirements
- [ ] User onboarding
- [ ] Core mobile features
- [ ] Push notifications
- [ ] Offline capability

## 3. Technical Requirements
- **Framework**: React Native/Flutter/Native
- **Backend API**: REST/GraphQL
- **State Management**: Redux/MobX
- **Analytics**: Firebase/Analytics

## 4. Design Requirements
- Material Design (Android) / Human Interface Guidelines (iOS)
- Accessibility compliance
- Dark/Light mode support
`,
      'api': `# ${projectName || 'API Service'} Specification

## 1. API Overview
- **Type**: REST/GraphQL API
- **Authentication**: JWT/OAuth2
- **Rate Limiting**: 1000 requests/hour

## 2. Endpoints
- [ ] Authentication endpoints
- [ ] Core resource CRUD operations
- [ ] Search and filtering
- [ ] File upload/download

## 3. Technical Requirements
- **Framework**: Express.js/FastAPI/Spring Boot
- **Database**: PostgreSQL/MongoDB
- **Caching**: Redis
- **Documentation**: OpenAPI/Swagger

## 4. Quality Requirements
- 99.9% uptime
- Response time < 200ms
- Comprehensive logging
- Error handling and recovery
`,
      'cli': `# ${projectName || 'CLI Tool'} Specification

## 1. CLI Overview
- **Purpose**: [What tasks does this CLI automate?]
- **Target Users**: Developers/System Administrators
- **Distribution**: npm/pip/binary

## 2. Commands
- [ ] \`init\` - Initialize new project
- [ ] \`build\` - Build project
- [ ] \`deploy\` - Deploy to production
- [ ] \`config\` - Manage configuration

## 3. Technical Requirements
- **Language**: Node.js/Python/Go/Rust
- **CLI Framework**: oclif/Click/Cobra
- **Configuration**: JSON/YAML files
- **Updates**: Auto-update mechanism

## 4. Usability Requirements
- Interactive prompts for complex operations
- Progress indicators for long operations
- Comprehensive help documentation
- Error messages with suggested solutions
`,
    }
    
    return templates[template as keyof typeof templates] || templates['web-app']
  }
}
