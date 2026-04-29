import type { Meta, StoryObj } from '@storybook/react';
import { BpmnModeler } from '../components/BpmnModeler';
import { createInitialDiagram, createStressDiagram } from '../model/factories';

const meta: Meta<typeof BpmnModeler> = {
  title: 'Modeler/BpmnModeler',
  component: BpmnModeler,
  parameters: {
    layout: 'fullscreen',
  },
  decorators: [
    (Story) => (
      <div style={{ height: '100vh', width: '100vw' }}>
        <Story />
      </div>
    ),
  ],
  tags: ['autodocs'],
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    initialDiagram: createInitialDiagram(),
  },
};

export const Stress1000: Story = {
  args: {
    initialDiagram: createStressDiagram(1000),
  },
};

export const Stress5000: Story = {
  args: {
    initialDiagram: createStressDiagram(5000),
  },
};
