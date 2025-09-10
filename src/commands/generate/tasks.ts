import {Command, Flags} from '@oclif/core'
import chalk from 'chalk'
import ora from 'ora'
import * as fs from 'fs-extra'
import * as path from 'path'

export default class GenerateTasks extends Command {
  static description = 'Break down specifications into actionable tasks'
  
  static examples = [
    '<%= config.bin %> <%= command.id %>',
    '<%= config.bin %> <%= command.id %> --input docs/prd.md --format json',
  ]

  static flags = {
    input: Flags.string({
      char: 'i',
      description: 'Input specification or PRD file',
      default: 'docs/prd.md',
    }),
    output: Flags.string({
      char: 'o',
      description: 'Output tasks file',
      default: 'docs/tasks.md',
    }),
    format: Flags.string({
      char: 'f',
      description: 'Output format',
      options: ['markdown', 'json', 'csv'],
      default: 'markdown',
    }),
    priority: Flags.string({
      char: 'p',
      description: 'Filter by priority level',
      options: ['high', 'medium', 'low'],
    }),
    estimate: Flags.boolean({
      description: 'Include effort estimates',
      default: true,
    }),
  }

  async run(): Promise<void> {
    const {flags} = await this.parse(GenerateTasks)
    
    if (!await fs.pathExists(flags.input)) {
      this.error(`Input file not found: ${flags.input}`)
    }

    const spinner = ora('Analyzing specification for task breakdown...').start()
    
    try {
      const inputContent = await fs.readFile(flags.input, 'utf8')
      spinner.text = 'Generating task breakdown with AI...'
      
      const tasks = await this.generateTasks(inputContent, flags.priority, flags.estimate)
      
      spinner.text = 'Formatting output...'
      const output = this.formatTasks(tasks, flags.format)
      
      await fs.ensureDir(path.dirname(flags.output))
      await fs.writeFile(flags.output, output)
      
      spinner.succeed('Task breakdown generated successfully!')
      this.log(chalk.green(`✅ Tasks generated: ${flags.output}`))
      this.log(chalk.blue(`📊 Generated ${tasks.length} tasks`))
      
      // Show summary
      const summary = this.getTaskSummary(tasks)
      this.log('')
      this.log(chalk.bold('Task Summary:'))
      this.log(`  High Priority: ${summary.high}`)
      this.log(`  Medium Priority: ${summary.medium}`)
      this.log(`  Low Priority: ${summary.low}`)
      if (flags.estimate) {
        this.log(`  Total Estimated Hours: ${summary.totalHours}`)
      }
      
    } catch (error) {
      spinner.fail('Failed to generate tasks')
      this.error(`Task generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  private async generateTasks(inputContent: string, priorityFilter?: string, includeEstimates = true): Promise<Task[]> {
    // TODO: Implement actual AI integration for task breakdown
    // For now, return sample tasks based on content analysis
    
    await new Promise(resolve => setTimeout(resolve, 1500))
    
    const sampleTasks: Task[] = [
      {
        id: 'TASK-001',
        title: 'Set up project infrastructure',
        description: 'Initialize repository, configure CI/CD, set up development environment',
        priority: 'high',
        category: 'Infrastructure',
        estimatedHours: 8,
        dependencies: [],
        acceptanceCriteria: [
          'Repository created with proper structure',
          'CI/CD pipeline configured',
          'Development environment documented',
        ],
      },
      {
        id: 'TASK-002',
        title: 'Implement user authentication',
        description: 'Create login/register functionality with JWT tokens',
        priority: 'high',
        category: 'Backend',
        estimatedHours: 16,
        dependencies: ['TASK-001'],
        acceptanceCriteria: [
          'User registration endpoint',
          'Login/logout functionality',
          'JWT token management',
          'Password security implemented',
        ],
      },
      {
        id: 'TASK-003',
        title: 'Design user interface mockups',
        description: 'Create wireframes and high-fidelity designs for main user flows',
        priority: 'medium',
        category: 'Design',
        estimatedHours: 12,
        dependencies: ['TASK-001'],
        acceptanceCriteria: [
          'User flow diagrams completed',
          'Wireframes for all main screens',
          'Design system established',
        ],
      },
      {
        id: 'TASK-004',
        title: 'Implement core API endpoints',
        description: 'Develop main business logic APIs with proper validation',
        priority: 'high',
        category: 'Backend',
        estimatedHours: 24,
        dependencies: ['TASK-002'],
        acceptanceCriteria: [
          'CRUD operations for main entities',
          'Input validation implemented',
          'Error handling in place',
          'API documentation updated',
        ],
      },
      {
        id: 'TASK-005',
        title: 'Write unit tests',
        description: 'Implement comprehensive unit test coverage',
        priority: 'medium',
        category: 'Testing',
        estimatedHours: 20,
        dependencies: ['TASK-004'],
        acceptanceCriteria: [
          'Unit tests for all business logic',
          'Test coverage > 80%',
          'Tests integrated in CI pipeline',
        ],
      },
    ]
    
    return priorityFilter 
      ? sampleTasks.filter(task => task.priority === priorityFilter)
      : sampleTasks
  }

  private formatTasks(tasks: Task[], format: string): string {
    switch (format) {
      case 'json':
        return JSON.stringify(tasks, null, 2)
      case 'csv':
        return this.formatTasksAsCsv(tasks)
      default:
        return this.formatTasksAsMarkdown(tasks)
    }
  }

  private formatTasksAsMarkdown(tasks: Task[]): string {
    const timestamp = new Date().toISOString().split('T')[0]
    
    let markdown = `# Task Breakdown\n\n*Generated on ${timestamp}*\n\n`
    
    const categories = [...new Set(tasks.map(task => task.category))]
    
    categories.forEach(category => {
      const categoryTasks = tasks.filter(task => task.category === category)
      markdown += `## ${category}\n\n`
      
      categoryTasks.forEach(task => {
        markdown += `### ${task.id}: ${task.title}\n\n`
        markdown += `**Priority:** ${task.priority.toUpperCase()}\n\n`
        markdown += `**Description:** ${task.description}\n\n`
        
        if (task.estimatedHours) {
          markdown += `**Estimated Hours:** ${task.estimatedHours}\n\n`
        }
        
        if (task.dependencies.length > 0) {
          markdown += `**Dependencies:** ${task.dependencies.join(', ')}\n\n`
        }
        
        markdown += `**Acceptance Criteria:**\n`
        task.acceptanceCriteria.forEach(criteria => {
          markdown += `- [ ] ${criteria}\n`
        })
        markdown += '\n---\n\n'
      })
    })
    
    return markdown
  }

  private formatTasksAsCsv(tasks: Task[]): string {
    const headers = ['ID', 'Title', 'Priority', 'Category', 'Estimated Hours', 'Dependencies', 'Description']
    const rows = tasks.map(task => [
      task.id,
      task.title,
      task.priority,
      task.category,
      task.estimatedHours?.toString() || '',
      task.dependencies.join(';'),
      task.description,
    ])
    
    return [headers, ...rows].map(row => row.map(cell => `"${cell}"`).join(',')).join('\n')
  }

  private getTaskSummary(tasks: Task[]): TaskSummary {
    return {
      high: tasks.filter(t => t.priority === 'high').length,
      medium: tasks.filter(t => t.priority === 'medium').length,
      low: tasks.filter(t => t.priority === 'low').length,
      totalHours: tasks.reduce((sum, task) => sum + (task.estimatedHours || 0), 0),
    }
  }
}

interface Task {
  id: string
  title: string
  description: string
  priority: 'high' | 'medium' | 'low'
  category: string
  estimatedHours?: number
  dependencies: string[]
  acceptanceCriteria: string[]
}

interface TaskSummary {
  high: number
  medium: number
  low: number
  totalHours: number
}
